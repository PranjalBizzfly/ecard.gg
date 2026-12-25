/* Social and payment marks for the footer (inline SVG, no external assets). */

export function SocialIcon({ name }: { name: string }) {
  switch (name) {
    case "Facebook":
      // Round Facebook mark: white disc, the "f" shows the tile's blue through it.
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.95.93-1.95 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" /></svg>;
    case "Instagram":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="3.7" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="16.9" cy="7.1" r="1.1" fill="currentColor" /></svg>;
    case "LinkedIn":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.6" cy="6.5" r="1.7" fill="currentColor" /><rect x="5.1" y="9.2" width="3" height="9.8" fill="currentColor" /><path fill="currentColor" d="M10.3 9.2h2.9v1.4c.5-.9 1.6-1.6 3.1-1.6 2.7 0 3.7 1.7 3.7 4.2V19h-3v-5.1c0-1.2-.4-2.1-1.6-2.1-1.3 0-2.1.9-2.1 2.2V19h-3z" /></svg>;
    case "X":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-5.9-5.5 5.9H2.6l7.1-8L2.2 3.5h6.2l4.3 5.4zm-1 15.2h1.7L7.4 5.2H5.6z" /></svg>;
    case "Email":
      // Solid white envelope; the flap line is the tile's red.
      return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.2" fill="currentColor" /><path d="m3.6 6.6 8.4 6.2 8.4-6.2" fill="none" stroke="#ea4335" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    default:
      return null;
  }
}

const Card = ({ children, label, bg = "#fff" }: { children: React.ReactNode; label: string; bg?: string }) => (
  <svg viewBox="0 0 50 32" role="img" aria-label={label}><title>{label}</title><rect width="50" height="32" rx="5" fill={bg} />{children}</svg>
);

/** Card marks shown in the footer, in this order. */
export const PAYMENT_MARKS = [
  { label: "Mastercard", svg: <Card label="Mastercard" bg="#1b1f6b"><circle cx="20.5" cy="16" r="7.5" fill="#eb001b" /><circle cx="29.5" cy="16" r="7.5" fill="#f79e1b" /><path d="M25 9.3a7.5 7.5 0 0 1 0 13.4 7.5 7.5 0 0 1 0-13.4z" fill="#ff5f00" /></Card> },
  { label: "Maestro", svg: <Card label="Maestro" bg="#0d4aa0"><circle cx="20.5" cy="16" r="7.5" fill="#eb001b" /><circle cx="29.5" cy="16" r="7.5" fill="#0099df" /><path d="M25 9.3a7.5 7.5 0 0 1 0 13.4 7.5 7.5 0 0 1 0-13.4z" fill="#6c6bbd" /></Card> },
  { label: "Diners Club", svg: <Card label="Diners Club"><circle cx="25" cy="16" r="9.5" fill="none" stroke="#0079be" strokeWidth="2.4" /><path d="M25 10.5v11" stroke="#0079be" strokeWidth="2.4" /></Card> },
  { label: "PayPal", svg: <Card label="PayPal"><text x="25" y="14" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontStyle="italic" fontSize="10" fill="#003087">Pay</text><text x="27" y="25" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontStyle="italic" fontSize="10" fill="#009cde">Pal</text></Card> },
  { label: "American Express", svg: <Card label="American Express" bg="#2e77bc"><text x="25" y="14.5" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontSize="7.5" fill="#fff">AMERICAN</text><text x="25" y="23" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontSize="7.5" fill="#fff">EXPRESS</text></Card> },
  { label: "Visa", svg: <Card label="Visa"><text x="25" y="21.5" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontStyle="italic" fontSize="14" fill="#1a1f71">VISA</text></Card> },
];
