import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { CommentDto } from './dto/comment.dto';

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(userId: number, page = 1, limit = 20) {
    const take = Math.min(Math.max(limit, 1), 50);
    const skip = (Math.max(page, 1) - 1) * take;
    const follows = await this.prisma.socialFollow.findMany({ where: { followerId: userId }, select: { followingId: true } });
    const followingIds = follows.map(f => f.followingId);
    const posts = await this.prisma.socialPost.findMany({
      where: followingIds.length ? { OR: [{ userId: { in: followingIds } }, { userId }] } : undefined,
      orderBy: { createdAt: 'desc' }, skip, take,
      include: { user: { select: { id: true, name: true } }, likes: { where: { userId }, select: { id: true } }, _count: { select: { likes: true, comments: true } } },
    });
    const popular = followingIds.length ? [] : await this.prisma.socialPost.findMany({
      orderBy: [{ likes: { _count: 'desc' } }, { createdAt: 'desc' }], take,
      include: { user: { select: { id: true, name: true } }, likes: { where: { userId }, select: { id: true } }, _count: { select: { likes: true, comments: true } } },
    });
    const result = (posts.length ? posts : popular).map(p => ({ ...p, liked: p.likes.length > 0, likes: undefined }));
    return { items: result, page, limit: take, hasMore: result.length === take };
  }

  createPost(userId: number, dto: CreatePostDto) {
    return this.prisma.socialPost.create({ data: { userId, title: dto.title, caption: dto.caption, imageUrl: dto.imageUrl, occasion: dto.occasion, productIds: dto.productIds || [] }, include: { user: { select: { id: true, name: true } }, _count: { select: { likes: true, comments: true } } } });
  }

  async like(userId: number, postId: number) {
    const post = await this.prisma.socialPost.findUnique({ where: { id: postId }, select: { id: true } });
    if (!post) throw new BadRequestException('Post not found');
    const existing = await this.prisma.socialLike.findUnique({ where: { postId_userId: { postId, userId } } });
    if (existing) { await this.prisma.socialLike.delete({ where: { id: existing.id } }); return { liked: false }; }
    await this.prisma.socialLike.create({ data: { postId, userId } }); return { liked: true };
  }

  comment(userId: number, postId: number, dto: CommentDto) {
    return this.prisma.socialComment.create({ data: { postId, userId, body: dto.body }, include: { user: { select: { id: true, name: true } } } });
  }

  comments(postId: number) { return this.prisma.socialComment.findMany({ where: { postId }, orderBy: { createdAt: 'desc' }, take: 100, include: { user: { select: { id: true, name: true } } } }); }

  async follow(userId: number, targetId: number) {
    if (userId === targetId) throw new BadRequestException('You cannot follow yourself');
    const target = await this.prisma.user.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!target) throw new BadRequestException('Creator not found');
    const existing = await this.prisma.socialFollow.findUnique({ where: { followerId_followingId: { followerId: userId, followingId: targetId } } });
    if (existing) { await this.prisma.socialFollow.delete({ where: { id: existing.id } }); return { following: false }; }
    await this.prisma.socialFollow.create({ data: { followerId: userId, followingId: targetId } }); return { following: true };
  }

  async shopThisLook(userId: number, postId: number) {
    const post = await this.prisma.socialPost.findUnique({ where: { id: postId }, select: { id: true, userId: true, productIds: true } });
    if (!post) throw new BadRequestException('Look not found');
    const ids = Array.from(new Set(post.productIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)));
    if (!ids.length) return { postId, creatorId: post.userId, items: [], subtotal: 0, creatorCommissionRate: 0.1 };
    const products = await this.prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true, name: true, brand: true, price: true, stock: true, imageUrl: true } });
    const subtotal = products.reduce((sum, p) => sum + Number(p.price), 0);
    return { postId, creatorId: post.userId, items: products, subtotal, creatorCommissionRate: 0.1, estimatedCreatorCommission: Math.round(subtotal * 0.1 * 100) / 100 };
  }

  async creator(userId: number, targetId: number) {
    const [user, posts, followers, following] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: targetId }, select: { id: true, name: true } }),
      this.prisma.socialPost.findMany({ where: { userId: targetId }, orderBy: { createdAt: 'desc' }, take: 30, include: { _count: { select: { likes: true, comments: true } } } }),
      this.prisma.socialFollow.count({ where: { followingId: targetId } }),
      this.prisma.socialFollow.findUnique({ where: { followerId_followingId: { followerId: userId, followingId: targetId } } }),
    ]);
    if (!user) throw new BadRequestException('Creator not found');
    return { user, posts, followers, following: !!following };
  }
}
