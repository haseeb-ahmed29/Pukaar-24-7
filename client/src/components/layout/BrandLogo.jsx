export default function BrandLogo({ size = 38 }) {
  return (
    <img
      src="/logo.svg"
      alt="Pukaar 24/7 Mehfooz Logo"
      width={size}
      height={size}
      className="flex-shrink-0"
      style={{ display: 'block', filter: 'drop-shadow(0 2px 6px rgba(220,53,69,0.28))' }}
    />
  );
}
