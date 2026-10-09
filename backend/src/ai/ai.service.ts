import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProfileDto } from './dto/profile.dto';
import { StyleRequestDto } from './dto/style-request.dto';
import { WardrobeDto } from './dto/wardrobe.dto';
import { SaveLookDto } from './dto/save-look.dto';
import { VisionService } from './vision.service';

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService, private readonly visionService: VisionService) {}

  async profile(userId: number) {
    return this.prisma.styleProfile.findUnique({ where: { userId } });
  }

  async upsertProfile(userId: number, dto: ProfileDto) {
    return this.prisma.styleProfile.upsert({
      where: { userId },
      create: { userId, ...dto },
      update: dto,
    });
  }

  async wardrobe(userId: number) {
    return this.prisma.wardrobeItem.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async addWardrobe(userId: number, dto: WardrobeDto) {
    return this.prisma.wardrobeItem.create({ data: { userId, ...dto } });
  }

  async deleteWardrobe(userId: number, id: number) {
    return this.prisma.wardrobeItem.deleteMany({ where: { id, userId } });
  }

  async savedLooks(userId: number) {
    return this.prisma.savedLook.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async saveLook(userId: number, dto: SaveLookDto) {
    return this.prisma.savedLook.create({ data: { userId, ...dto } });
  }

  async interaction(userId: number, dto: { productId: number; action: string; context?: string }) {
    const allowed = ['VIEW', 'LIKE', 'SAVE', 'CART', 'DISMISS'];
    if (!allowed.includes(dto.action)) throw new Error('Unsupported interaction');
    return this.prisma.styleInteraction.create({ data: { userId, productId: Number(dto.productId), action: dto.action, context: dto.context?.slice(0, 80) } });
  }

  async dailyFeed(userId: number) {
    const [profile, interactions, wardrobe] = await Promise.all([
      this.prisma.styleProfile.findUnique({ where: { userId } }),
      this.prisma.styleInteraction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100, include: { product: true } }),
      this.prisma.wardrobeItem.findMany({ where: { userId }, take: 40 }),
    ]);
    const likedBrands = new Set(interactions.filter(i => ['LIKE','SAVE','CART'].includes(i.action)).map(i => i.product.brand.toLowerCase()));
    const preferred = [...(profile?.preferredStyles || []), ...(profile?.preferredColors || []), ...(profile?.favoriteOccasions || [])].map(x => x.toLowerCase());
    const excluded = new Set(interactions.filter(i => i.action === 'DISMISS').map(i => i.productId));
    const products = await this.prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0 }, id: { notIn: [...excluded] } },
      include: { images: { where: { isPrimary: true }, take: 1 }, variants: { where: { isActive: true }, take: 6 } },
      orderBy: { createdAt: 'desc' }, take: 80,
    });
    const scored = products.map(product => {
      const text = `${product.name} ${product.description} ${product.brand} ${product.audience || ''}`.toLowerCase();
      let score = 0;
      if (likedBrands.has(product.brand.toLowerCase())) score += 8;
      score += preferred.reduce((n, term) => n + (text.includes(term) ? 3 : 0), 0);
      if (profile?.budgetMaxPaise && product.price * 100 <= profile.budgetMaxPaise) score += 2;
      if (profile?.budgetMinPaise && product.price * 100 >= profile.budgetMinPaise) score += 1;
      if (wardrobe.some(w => w.color && text.includes(w.color.toLowerCase()))) score += 2;
      score += Math.max(0, 4 - Math.floor((Date.now() - product.createdAt.getTime()) / 86400000));
      return { product, score };
    }).sort((a,b) => b.score - a.score).slice(0, 16).map(x => x.product);
    return {
      greeting: 'Your Vastra daily edit',
      subtitle: wardrobe.length ? `Styled around your ${wardrobe.length} wardrobe pieces and recent taste.` : 'A fresh edit based on your style preferences and what is trending.',
      products: scored,
      signals: { wardrobeCount: wardrobe.length, preferenceCount: preferred.length, learnedFrom: interactions.length },
    };
  }

  async personalizedHome(userId: number) {
    const [profile, interactions, wardrobe, products] = await Promise.all([
      this.prisma.styleProfile.findUnique({ where: { userId } }),
      this.prisma.styleInteraction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 160, include: { product: true } }),
      this.prisma.wardrobeItem.findMany({ where: { userId }, take: 60 }),
      this.prisma.product.findMany({
        where: { isActive: true, stock: { gt: 0 } },
        include: { images: { where: { isPrimary: true }, take: 1 }, variants: { where: { isActive: true }, take: 6 } },
        orderBy: { createdAt: 'desc' }, take: 160,
      }),
    ]);

    const positive = new Map<number, number>();
    const negative = new Set<number>();
    const brands = new Map<string, number>();
    const terms = new Map<string, number>();
    const actionWeight: Record<string, number> = { VIEW: 1, LIKE: 5, SAVE: 7, CART: 10, DISMISS: -12 };
    for (const i of interactions) {
      const w = actionWeight[i.action] ?? 0;
      positive.set(i.productId, (positive.get(i.productId) || 0) + w);
      if (i.action === 'DISMISS') negative.add(i.productId);
      const brand = (i.product?.brand || '').trim().toLowerCase();
      if (brand && w > 0) brands.set(brand, (brands.get(brand) || 0) + w);
      if (w > 0) {
        `${i.product?.name || ''} ${i.product?.description || ''} ${i.product?.audience || ''}`.toLowerCase()
          .split(/[^a-z0-9]+/).filter(x => x.length > 3).forEach(t => terms.set(t, (terms.get(t) || 0) + w));
      }
    }

    const preferred = [...(profile?.preferredStyles || []), ...(profile?.preferredColors || []), ...(profile?.favoriteOccasions || [])].map(x => x.toLowerCase());
    const topBrand = [...brands.entries()].sort((a,b) => b[1]-a[1])[0]?.[0];
    const scored = products.filter(p => !negative.has(p.id)).map(product => {
      const text = `${product.name} ${product.description || ''} ${product.brand || ''} ${product.audience || ''}`.toLowerCase();
      let score = positive.get(product.id) || 0;
      const matched = preferred.filter(t => text.includes(t));
      score += matched.length * 4;
      if (topBrand && product.brand?.toLowerCase() === topBrand) score += 8;
      for (const [term, weight] of terms) if (text.includes(term)) score += Math.min(6, weight / 4);
      if (profile?.budgetMaxPaise && product.price * 100 <= profile.budgetMaxPaise) score += 3;
      if (profile?.budgetMinPaise && product.price * 100 >= profile.budgetMinPaise) score += 1;
      if (wardrobe.some(w => w.color && text.includes(w.color.toLowerCase()))) score += 2;
      const ageDays = Math.max(0, (Date.now() - product.createdAt.getTime()) / 86400000);
      score += Math.max(0, 6 - ageDays / 5);
      return { product, score, reasons: [
        topBrand && product.brand?.toLowerCase() === topBrand ? 'Matches a brand you engage with' : null,
        matched.length ? `Matches ${matched.slice(0,2).join(' + ')}` : null,
        wardrobe.some(w => w.color && text.includes(w.color.toLowerCase())) ? 'Works with your wardrobe' : null,
        ageDays < 10 ? 'New arrival' : null,
      ].filter(Boolean) as string[] };
    }).sort((a,b) => b.score-a.score);

    // Diversity guard: avoid filling the first screen with one brand/audience.
    const seenBrands = new Map<string, number>();
    const selected: typeof scored = [];
    for (const item of scored) {
      const key = (item.product.brand || 'VASTRA').toLowerCase();
      const count = seenBrands.get(key) || 0;
      if (count >= 3) continue;
      selected.push(item); seenBrands.set(key, count + 1);
      if (selected.length >= 24) break;
    }

    return {
      title: 'Your Vastra, uniquely yours',
      subtitle: interactions.length ? 'Your taste is learning in real time from what you view, save, like and buy.' : 'Start exploring and Vastra will learn your style.',
      sections: [
        { key: 'top-picks', title: 'Made for you', products: selected.slice(0, 8) },
        { key: 'new-for-you', title: 'New for your taste', products: selected.slice(8, 16) },
        { key: 'complete-the-look', title: 'Complete your wardrobe', products: selected.slice(16, 24) },
      ],
      signals: { interactions: interactions.length, wardrobe: wardrobe.length, topBrand: topBrand || null, preferenceCount: preferred.length },
    };
  }

  async multimodalStyle(userId: number, body: { occasion?: string; prompt?: string; budgetPaise?: string; garmentId?: string }, image?: Express.Multer.File) {
    const occasion = body.occasion || 'Everyday';
    const prompt = body.prompt || '';
    const budgetPaise = body.budgetPaise ? Number(body.budgetPaise) : undefined;
    const base = await this.style(userId, { occasion, prompt, budgetPaise } as any);
    let visual: any = null;
    if (image) {
      try {
        visual = await this.visionService.run('VISUAL_SEARCH', image, { query: prompt, occasion, budgetPaise, garmentId: body.garmentId });
      } catch (_) {
        // The controller intentionally remains useful when a production vision provider is not configured.
      }
    }
    const detected = Array.isArray(visual?.detectedItems) ? visual.detectedItems : [];
    const products = Array.isArray(visual?.products) && visual.products.length ? visual.products : (base as any).products || [];
    return {
      mode: 'vastra-multimodal-stylist-v1',
      occasion,
      budgetPaise: budgetPaise ?? null,
      userMessage: prompt || `Style me for ${occasion}`,
      imageAnalyzed: Boolean(image),
      detectedItems: detected,
      explanation: visual?.explanation || `I combined your ${occasion.toLowerCase()} brief with your Vastra taste profile and live inventory.`,
      look: {
        title: `${occasion} look, personalized for you`,
        items: products.slice(0, 6),
        totalPaise: products.slice(0, 6).reduce((sum: number, p: any) => sum + Math.round(Number(p.price || 0) * 100), 0),
      },
      provider: visual ? 'vision-provider' : 'vastra-ranking-fallback',
    };
  }

  async style(userId: number, dto: StyleRequestDto) {
    const [profile, wardrobe, products] = await Promise.all([
      this.prisma.styleProfile.findUnique({ where: { userId } }),
      this.prisma.wardrobeItem.findMany({ where: { userId }, take: 50 }),
      this.prisma.product.findMany({
        where: { isActive: true, stock: { gt: 0 }, ...(dto.budgetPaise ? { price: { lte: dto.budgetPaise / 100 } } : {}) },
        include: { images: { where: { isPrimary: true }, take: 1 }, variants: { where: { isActive: true }, take: 5 } },
        orderBy: { createdAt: 'desc' }, take: 30,
      }),
    ]);

    const prompt = `${dto.occasion} ${dto.prompt || ''}`.toLowerCase();
    const keywords = prompt.includes('wedding') || prompt.includes('festive') ? ['kurta', 'ethnic', 'blazer'] : prompt.includes('casual') || prompt.includes('weekend') ? ['t-shirt', 'denim', 'casual'] : ['shirt', 'trouser', 'formal'];
    const ranked = products.sort((a, b) => {
      const as = `${a.name} ${a.description} ${a.brand}`.toLowerCase();
      const bs = `${b.name} ${b.description} ${b.brand}`.toLowerCase();
      const score = (s: string) => keywords.reduce((n, k) => n + (s.includes(k) ? 3 : 0), 0) + (profile?.preferredStyles || []).reduce((n, k) => n + (s.includes(k.toLowerCase()) ? 1 : 0), 0);
      return score(bs) - score(as);
    });

    return {
      mode: 'vastra-ranking-v1',
      occasion: dto.occasion,
      budgetPaise: dto.budgetPaise ?? null,
      wardrobeMatches: wardrobe.slice(0, 6),
      products: ranked.slice(0, 12),
      explanation: `Curated for ${dto.occasion.toLowerCase()} using your saved preferences, wardrobe and available inventory.`,
    };
  }
}
