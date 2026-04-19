import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SellerApplication, SellerApplicationSchema } from './seller-application.schema';
import { SellersController } from './sellers.controller';
import { SellersService } from './sellers.service';
import { UsersModule } from '../users/users.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SellerApplication.name, schema: SellerApplicationSchema },
    ]),
    UsersModule,
    WhatsappModule,
  ],
  controllers: [SellersController],
  providers: [SellersService],
  exports: [SellersService],
})
export class SellersModule {}
