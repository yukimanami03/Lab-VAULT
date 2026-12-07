export const equipmentThumbnailStyles = {
  fallbackIcon: 'w-6 h-6 text-[#315C43]',
  fallbackContainer: (className: string) =>
    `${className} bg-[#F4F7F2] border-b border-[#D5E1D2] flex flex-col items-center justify-center gap-2 text-center p-3`,
  fallbackLabel: 'text-xs font-medium text-[#315C43] line-clamp-1',
  image: (className: string) => `${className} object-cover bg-[#F4F7F2]`,
};
