import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, WHATSAPP_CONFIG } from '../config/whatsapp';
import { useToastStore } from '../store/toastStore';
import { cn } from '../utils/format';

interface WhatsAppButtonProps {
  message: string;
  label?: string;
  variant?: 'primary' | 'outline' | 'subtle' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  fullWidth?: boolean;
}

export function WhatsAppButton({
  message,
  label = 'Enquire on WhatsApp',
  variant = 'primary',
  size = 'md',
  className,
  fullWidth = false,
}: WhatsAppButtonProps) {
  const showToast = useToastStore((s) => s.showToast);
  const href = buildWhatsAppUrl(message);

  const handleClick = () => {
    if (!WHATSAPP_CONFIG.isConfigured) {
      showToast({
        title: 'WhatsApp enquiry message prepared',
        description:
          'Business WhatsApp number is currently using a placeholder in src/config/business.ts. Opening WhatsApp message composer.',
        type: 'info',
      });
    }
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={cn(
        'inline-flex items-center justify-center gap-2.5 rounded-md font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold/50',
        size === 'sm' && 'px-3.5 py-2 text-xs',
        size === 'md' && 'px-5 py-3 text-sm',
        size === 'lg' && 'px-7 py-3.5 text-sm tracking-wide',
        variant === 'primary' &&
          'bg-[#256D4B] hover:bg-[#1E593D] text-white shadow-sm hover:shadow',
        variant === 'dark' &&
          'bg-chocolate hover:bg-walnut text-cream border border-gold/30',
        variant === 'outline' &&
          'border border-walnut/30 bg-white/80 hover:bg-beige/60 text-chocolate',
        variant === 'subtle' &&
          'bg-beige/70 hover:bg-beige text-chocolate',
        fullWidth && 'w-full',
        className
      )}
    >
      <MessageCircle className={cn(size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
      <span>{label}</span>
    </a>
  );
}
