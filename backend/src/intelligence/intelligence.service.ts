import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const WEIGHTS: Record<string, number> = { VIEW: 1, IMPRESSION: .2, SAVE: 4, LIKE: 3, CART: 6, PURCHASE: 10, DISMISS: -4, SHARE: 3 };

@Injectable()
export class IntelligenceService {
  constructor(private readonly prisma: PrismaService) {}

  async track(userId: number, body: any) {
    const type = String(body?.type || 'VIEW').toUpperCase().slice(0, 40);
    return this.prisma.intelligenceEvent.create({ data: {
      userId, type, productId: body?.productId ? Number(body.productId) : undefined,
      sessionId: body?.sessionId ? String(body.sessionId).slice(0, 120) : undefined,
      context: body?.context ? String(body.context).slice(0, 120) : undefined,
      metadata: body?.metadata || undefined,
    }});
  }

  async setContext(userId: number, body: any) {
    // FashionContext.userId is indexed but not unique in schema.prisma, so use
    // findFirst + update/create instead of upsert({ where: { userId } }).
    const data = {
      occasion: body?.occasion,
      weather: body?.weather,
      temperature: body?.temperature == null ? undefined : Number(body.temperature),
      city: body?.city,
      budget: body?.budget == null ? undefined : Number(body.budget),
      notes: body?.notes,
    };
    const existing = await this.prisma.fashionContext.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    if (existing) {
      return this.prisma.fashionContext.update({ where: { id: existing.id }, data });
    }
    return this.prisma.fashionContext.create({ data: { userId, ...data } });
  }

  async feed(userId: number) {
    const [profile, context, recent, products] = await Promise.all([
      this.prisma.styleProfile.findUnique({ where: { userId } }),
      this.prisma.fashionContext.findFirst({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
      this.prisma.intelligenceEvent.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 120 }),
      this.prisma.product.findMany({ where: { isActive: true, stock: { gt: 0 } }, include: { images: true }, orderBy: { createdAt: 'desc' }, take: 120 }),
    ]);
    const scores = new Map<number, number>();
    for (const e of recent) if (e.productId) scores.set(e.productId, (scores.get(e.productId) || 0) + (WEIGHTS[e.type] ?? 0));
    const styles = new Set((profile?.preferredStyles || []).map(x => x.toLowerCase()));
    const colors = new Set((profile?.preferredColors || []).map(x => x.toLowerCase()));
    const max = profile?.budgetMaxPaise ? profile.budgetMaxPaise / 100 : context?.budget;
    const ranked = products.map(p => {
      let score = scores.get(p.id) || 0;
      const text = `${p.name} ${p.brand} ${p.description}`.toLowerCase();
      for (const s of styles) if (text.includes(s)) score += 4;
      for (const c of colors) if (text.includes(c)) score += 2;
      if (max && p.price <= max) score += 3;
      if (max && p.price > max * 1.35) score -= 5;
      if (context?.occasion && text.includes(context.occasion.toLowerCase())) score += 3;
      score += Math.max(0, 3 - Math.floor((Date.now() - p.createdAt.getTime()) / 86400000 / 14));
      return { product: p, score };
    }).sort((a,b) => b.score-a.score).slice(0, 24);
    return { context, generatedAt: new Date().toISOString(), sections: [{ key: 'LIVE_FOR_YOU', title: 'Live For You', products: ranked.slice(0,8) }, { key: 'RIGHT_NOW', title: context?.occasion ? `Perfect for ${context.occasion}` : 'Right now', products: ranked.slice(8,16) }, { key: 'DISCOVER', title: 'Discover next', products: ranked.slice(16,24) }] };
  }
}
