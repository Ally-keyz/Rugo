import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as dotenv from 'dotenv';
dotenv.config();

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly apiUrl = process.env.WHATSAPP_API_URL;
  private readonly phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  private readonly token = process.env.WHATSAPP_API_TOKEN;

  private formatPhone(phone: string): string {
    // Normalize to international format for WhatsApp: 250XXXXXXXXX
    let p = phone.replace(/\s+/g, '').replace(/^\+/, '');
    if (p.startsWith('07') || p.startsWith('07')) {
      p = '250' + p.substring(1);
    } else if (p.startsWith('0')) {
      p = '250' + p.substring(1);
    }
    return p;
  }

  private async sendMessage(to: string, message: string): Promise<void> {
    const phone = this.formatPhone(to);
    try {
      await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: phone,
          type: 'text',
          text: { body: message },
        },
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
            'Content-Type': 'application/json',
          },
        },
      );
      this.logger.log(`WhatsApp sent to ${phone}`);
    } catch (error) {
      this.logger.error(`WhatsApp failed to ${phone}: ${error?.response?.data?.error?.message || error.message}`);
    }
  }

  async notifySellerApproved(phone: string, fullName: string): Promise<void> {
    const message =
      `Hello ${fullName}! 🎉\n\n` +
      `Your seller account on Rwanda Housing Platform has been *approved*.\n\n` +
      `You can now list properties for rent or sale.\n` +
      `Login at: https://rwandahousing.rw\n\n` +
      `---\nMurakaza neza ${fullName}! 🎉\n` +
      `Konti yawe y\'umuguzi ku Rwanda Housing Platform *yemejwe*.\n` +
      `Ubu urashobora gutangaza inzu kugira ngo zikorwe cyangwa zigurishwe.`;
    await this.sendMessage(phone, message);
  }

  async notifySellerRejected(phone: string, fullName: string): Promise<void> {
    const message =
      `Hello ${fullName},\n\n` +
      `Unfortunately, your seller application has been *rejected*.\n` +
      `Please contact support for more information.\n\n` +
      `---\nMurakaza neza ${fullName},\n` +
      `Icyifuzo cyawe cy\'umuguzi *cyanzwe*.\n` +
      `Twunganire kugira ngo ubone amakuru menshi.`;
    await this.sendMessage(phone, message);
  }

  async notifyBookingConfirmed(
    buyerPhone: string,
    buyerName: string,
    propertyTitle: string,
    sellerPhone: string,
  ): Promise<void> {
    const message =
      `Hello ${buyerName}! ✅\n\n` +
      `Your booking for *${propertyTitle}* is confirmed.\n` +
      `Seller Contact: *${sellerPhone}*\n\n` +
      `Please contact the seller directly to arrange a visit.\n\n` +
      `---\nMurakaza neza ${buyerName}! ✅\n` +
      `Iya ${propertyTitle} yemejwe.\n` +
      `Nimero ya nyir\'inzu: *${sellerPhone}*`;
    await this.sendMessage(buyerPhone, message);
  }

  async notifySellerNewBooking(
    sellerPhone: string,
    sellerName: string,
    propertyTitle: string,
    buyerName: string,
    buyerPhone: string,
  ): Promise<void> {
    const message =
      `Hello ${sellerName}! 🏠\n\n` +
      `Someone booked your property: *${propertyTitle}*\n` +
      `Buyer: ${buyerName}\n` +
      `Buyer Phone: *${buyerPhone}*\n\n` +
      `---\nMurakaza neza ${sellerName}! 🏠\n` +
      `Umuntu yatanze inzu yawe: *${propertyTitle}*\n` +
      `Muguzi: ${buyerName} - ${buyerPhone}`;
    await this.sendMessage(sellerPhone, message);
  }

  async notifyPaymentSuccess(
    phone: string,
    name: string,
    amount: number,
    type: string,
  ): Promise<void> {
    const typeText = type === 'listing' ? 'Property Listing Fee' : 'Booking Fee';
    const typeRw = type === 'listing' ? 'Amafaranga yo gutangaza' : 'Amafaranga yo kwegura';
    const message =
      `Hello ${name}! 💰\n\n` +
      `Payment of *${amount} RWF* for *${typeText}* was received successfully.\n\n` +
      `---\nMurakaza neza ${name}! 💰\n` +
      `Ubwishyu bwa *${amount} RWF* bwa *${typeRw}* bwakiriwe neza.`;
    await this.sendMessage(phone, message);
  }
}
