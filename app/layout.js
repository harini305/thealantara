import '@fontsource/spectral/latin-500.css';
import '@fontsource/spectral/latin-600.css';
import '@fontsource/mulish/latin-400.css';
import '@fontsource/mulish/latin-600.css';
import '@fontsource/mulish/latin-700.css';
import './globals.css';

export const metadata = {
  title: 'The Alantara Sanur: boutique heritage resort in Sanur, Bali',
  description: 'A boutique resort in a lush garden in the heart of Sanur, 15 minutes from Ngurah Rai Airport: deluxe rooms, suites and pool villas, Pesisi Restaurant, Pudak Spa and stay packages.',
  icons: { icon: '/img/icon-64.png' },
};
export const viewport = { themeColor: '#580224' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
