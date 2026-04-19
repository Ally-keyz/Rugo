import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import * as dotenv from 'dotenv';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SellersModule } from './sellers/sellers.module';
import { PropertiesModule } from './properties/properties.module';
import { BookingsModule } from './bookings/bookings.module';
import { PaymentsModule } from './payments/payments.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

dotenv.config();

@Module({
  imports: [
    // Rate limiting: 100 requests per minute
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // MongoDB connection
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/rwanda-housing', {
      connectionFactory: (connection) => {
        connection.on('connected', () => console.log('✅ MongoDB connected'));
        connection.on('error', (err) => console.error('❌ MongoDB error:', err));
        return connection;
      },
    }),

    AuthModule,
    UsersModule,
    SellersModule,
    PropertiesModule,
    BookingsModule,
    PaymentsModule,
    WhatsappModule,
  ],
})
export class AppModule {}
