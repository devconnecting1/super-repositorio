// Número do WhatsApp com DDI e DDD, só dígitos. Se ficar vazio, o link some do site.
export const whatsappNumber: string = "5521974699723";

export const whatsappUrl = whatsappNumber ? `https://wa.me/${whatsappNumber}` : null;
