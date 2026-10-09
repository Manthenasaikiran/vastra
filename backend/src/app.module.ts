import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// ===============================
// CORE
// ===============================

import { PrismaModule } from './prisma/prisma.module';

// ===============================
// AUTH
// ===============================

import { AuthModule } from './auth/auth.module';

// ===============================
// CART
// ===============================

import { CartModule } from './cart/cart.module';

// ===============================
// PRODUCTS
// ===============================

import { ProductsModule } from './products/products.module';

// ===============================
// USERS
// ===============================

import { UsersModule } from './users/users.module';

// ===============================
// WISHLIST
// ===============================

import { WishlistModule } from './wishlist/wishlist.module';

// ===============================
// ORDERS
// ===============================

import { OrderModule } from './order/order.module';

// ===============================
// PAYMENT
// ===============================

import { PaymentModule } from './payment/payment.module';

// ===============================
// UPLOAD
// ===============================

import { UploadModule } from './upload/upload.module';
import { DeliveryModule } from './delivery/delivery.module';
import { NotificationModule } from './notification/notification.module';
import { SocialModule } from './social/social.module';
import { ReturnModule } from './return/return.module';
import { LocationsModule } from './locations/locations.module';
import { AiModule } from './ai/ai.module';
import { CreatorModule } from './creator/creator.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { IntelligenceModule } from './intelligence/intelligence.module';

@Module({
  imports: [
    // ==========================================
    // CONFIGURATION
    // Loads .env variables
    // ==========================================

    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // ==========================================
    // DATABASE
    // ==========================================

    PrismaModule,

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    AuthModule,

    // ==========================================
    // PRODUCTS
    // ==========================================

    ProductsModule,

    // ==========================================
    // CART
    // ==========================================

    CartModule,

    // ==========================================
    // USERS
    // ==========================================

    UsersModule,

    // ==========================================
    // WISHLIST
    // ==========================================

    WishlistModule,

    // ==========================================
    // ORDERS
    // ==========================================

    OrderModule,

    // ==========================================
    // PAYMENT
    // ==========================================

    PaymentModule,

    // ==========================================
    // IMAGE UPLOAD
    // ==========================================

    UploadModule,
    DeliveryModule,
    NotificationModule,
    SocialModule,
    ReturnModule,
    LocationsModule,
    AiModule,
    CreatorModule,
    LoyaltyModule,
    IntelligenceModule,
  ],
})
export class AppModule {}