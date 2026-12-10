import { BUSINESS_CONFIG } from './business';
import { CartItem, CustomizationSelection, Product } from '../types';
import { formatINR } from '../utils/format';

/**
 * Central WhatsApp Configuration & Message Builders.
 * Uses BUSINESS_CONFIG.contact.whatsappNumber when configured; otherwise creates a shareable pre-filled WhatsApp intent.
 */
export const WHATSAPP_CONFIG = {
  get isConfigured(): boolean {
    const clean = BUSINESS_CONFIG.contact.whatsappNumber.replace(/\D/g, '');
    return clean.length >= 10;
  },

  get cleanNumber(): string {
    return BUSINESS_CONFIG.contact.whatsappNumber.replace(/\D/g, '');
  },
};

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  if (WHATSAPP_CONFIG.isConfigured) {
    return `https://wa.me/${WHATSAPP_CONFIG.cleanNumber}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildGeneralWhatsAppMessage(): string {
  return `Hello ${BUSINESS_CONFIG.brandName}, I would like to enquire about your wooden furniture collection and pricing.`;
}

export function buildProductWhatsAppMessage(
  product: Product,
  quantity = 1,
  selectedColor?: string,
  customization?: CustomizationSelection
): string {
  const lines = [
    `Hello ${BUSINESS_CONFIG.brandName}, I am interested in your ${product.name} (${product.category}).`,
    `Indicative Sample Price: ${formatINR(product.price)}`,
    `Quantity: ${quantity}`,
  ];

  if (selectedColor) {
    lines.push(`Preferred Finish/Colour: ${selectedColor}`);
  }
  if (customization?.preferredDimensions) {
    lines.push(`Preferred Dimensions: ${customization.preferredDimensions}`);
  }
  if (customization?.woodType) {
    lines.push(`Preferred Wood Type: ${customization.woodType}`);
  }
  if (customization?.finishColor) {
    lines.push(`Custom Colour & Finish: ${customization.finishColor}`);
  }
  if (customization?.customNotes) {
    lines.push(`Custom Requirements: ${customization.customNotes}`);
  }

  lines.push('Please share more details, current availability, and final pricing.');
  return lines.join('\n');
}

export function buildCartWhatsAppMessage(items: CartItem[], total: number): string {
  const lines = [
    `Hello ${BUSINESS_CONFIG.brandName}, I would like to place an enquiry for the following furniture items:`,
    '',
  ];

  items.forEach((item, index) => {
    const lineTotal = item.product.price * item.quantity;
    lines.push(
      `${index + 1}. ${item.product.name} — Qty: ${item.quantity} × ${formatINR(
        item.product.price
      )} = ${formatINR(lineTotal)}`
    );
    if (item.selectedColor) {
      lines.push(`   Finish: ${item.selectedColor}`);
    }
    if (item.customization?.preferredDimensions) {
      lines.push(`   Custom Dimensions: ${item.customization.preferredDimensions}`);
    }
    if (item.customization?.woodType) {
      lines.push(`   Wood: ${item.customization.woodType}`);
    }
    if (item.customization?.customNotes) {
      lines.push(`   Notes: ${item.customization.customNotes}`);
    }
  });

  lines.push('');
  lines.push(`Indicative Cart Subtotal: ${formatINR(total)}`);
  lines.push('Note: Pricing is indicative; please share a confirmed quotation and delivery timeline.');

  return lines.join('\n');
}

export interface CustomFurnitureEnquiryPayload {
  customerName: string;
  phoneNumber: string;
  email?: string;
  furnitureType: string;
  woodType: string;
  dimensions: string;
  colorFinish: string;
  budget: string;
  description: string;
  referenceImagesCount?: number;
}

export function buildCustomFurnitureWhatsAppMessage(payload: CustomFurnitureEnquiryPayload): string {
  const lines = [
    `Hello ${BUSINESS_CONFIG.brandName}, I have a custom furniture enquiry:`,
    '',
    `Name: ${payload.customerName}`,
    `Phone: ${payload.phoneNumber}`,
    ...(payload.email ? [`Email: ${payload.email}`] : []),
    `Furniture Type: ${payload.furnitureType}`,
    `Preferred Wood: ${payload.woodType}`,
    `Required Dimensions: ${payload.dimensions}`,
    `Colour & Finish: ${payload.colorFinish}`,
    `Approximate Budget: ${payload.budget}`,
    `Design Requirements: ${payload.description}`,
  ];

  if (payload.referenceImagesCount && payload.referenceImagesCount > 0) {
    lines.push(
      `Reference Images: ${payload.referenceImagesCount} image(s) attached locally (I will share them in this WhatsApp chat).`
    );
  }

  lines.push('');
  lines.push('Please review my requirements and share a custom quotation.');
  return lines.join('\n');
}

export interface ContactEnquiryPayload {
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
}

export function buildContactWhatsAppMessage(payload: ContactEnquiryPayload): string {
  return [
    `Hello ${BUSINESS_CONFIG.brandName},`,
    `Name: ${payload.name}`,
    `Phone: ${payload.phone}`,
    ...(payload.email ? [`Email: ${payload.email}`] : []),
    `Subject: ${payload.subject}`,
    `Message: ${payload.message}`,
  ].join('\n');
}
