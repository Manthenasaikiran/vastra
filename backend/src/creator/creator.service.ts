import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateCreatorDto } from './dto/update-creator.dto';
import { CreateCollectionDto } from './dto/create-collection.dto';

@Injectable()
export class CreatorService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureProfile(userId: number) {
    const existing = await this.prisma.creatorProfile.findUnique({ where: { userId } });
    if (existing) return existing;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    if (!user) throw new BadRequestException('User not found');
    const base = (user.name || 'creator').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'creator';
    let handle = base;
    let n = 1;
    while (await this.prisma.creatorProfile.findUnique({ where: { handle } })) handle = `${base}${++n}`;
    return this.prisma.creatorProfile.create({ data: { userId, handle, bio: 'Fashion creator on Vastra', niche: 'Fashion' } });
  }

  async me(userId: number) {
    const profile = await this.ensureProfile(userId);
    const [collections, posts, clicks, commissions] = await Promise.all([
      this.prisma.creatorCollection.findMany({ where: { creatorId: profile.id, isActive: true }, orderBy: { createdAt: 'desc' } }),
      this.prisma.socialPost.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50, include: { _count: { select: { likes: true, comments: true } } } }),
      this.prisma.creatorClick.count({ where: { creatorId: profile.id } }),
      this.prisma.creatorCommission.findMany({ where: { creatorId: profile.id }, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);
    const earnedPaise = commissions.reduce((s, x) => s + x.commissionPaise, 0);
    return { profile, collections, posts, metrics: { clicks, posts: posts.length, followers: await this.prisma.socialFollow.count({ where: { followingId: userId } }), earnedPaise, pendingPaise: commissions.filter(x => x.status === 'PENDING').reduce((s,x)=>s+x.commissionPaise,0) }, commissions };
  }

  async update(userId: number, dto: UpdateCreatorDto) {
    const profile = await this.ensureProfile(userId);
    if (dto.handle && dto.handle !== profile.handle) {
      const taken = await this.prisma.creatorProfile.findUnique({ where: { handle: dto.handle } });
      if (taken) throw new BadRequestException('Handle is already taken');
    }
    return this.prisma.creatorProfile.update({ where: { id: profile.id }, data: dto });
  }

  async createCollection(userId: number, dto: CreateCollectionDto) {
    const profile = await this.ensureProfile(userId);
    const ids = Array.from(new Set((dto.productIds || []).filter(Number.isInteger).map(Number)));
    const products = ids.length ? await this.prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true } }) : [];
    const validIds = products.map(p => p.id);
    return this.prisma.creatorCollection.create({ data: { creatorId: profile.id, title: dto.title, description: dto.description, imageUrl: dto.imageUrl, productIds: validIds } });
  }

  async referral(userId: number, source: { postId?: number; collectionId?: number }) {
    const profile = await this.ensureProfile(userId);
    const referralCode = `vst_${profile.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
    return this.prisma.creatorClick.create({ data: { creatorId: profile.id, postId: source.postId, collectionId: source.collectionId, referralCode }, select: { referralCode: true } });
  }
}
