
import { Link } from 'react-router-dom';
import {
  Instagram,
  Facebook,
  Twitter,
  Mail,
  MapPin,
  Phone,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { t } from '../i18n';

const socialLinks = [
  {
    name: 'Instagram',
    icon: Instagram,
    href: '#',
  },
  {
    name: 'Facebook',
    icon: Facebook,
    href: '#',
  },
  {
    name: 'Twitter',
    icon: Twitter,
    href: '#',
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-[#eee7df] bg-[#29231f] text-white">

      {/* Decorative Background */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#a77b55]/10 blur-[100px]" />

      <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-16 lg:py-20">

          {/* Brand Section */}
          <div className="space-y-6">

            <Link to="/" className="inline-block">

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#b38b68]/50 bg-[#a77b55]/10">
                  <Sparkles
                    size={21}
                    className="text-[#c6a17e]"
                    strokeWidth={1.4}
                  />
                </div>

                <div>
                  <h3 className="font-serif text-2xl font-semibold tracking-wide text-white">
                    Melake Mihiret
                  </h3>
                  <p className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.35em] text-[#c6a17e]">
                    {t('Cosmetics')}
                  </p>
                </div>

              </div>

            </Link>

            <p className="max-w-sm text-sm leading-7 text-[#b9aea4]">
              {t('Premium cosmetics crafted with care for the modern individual. Discover beauty, confidence, and elegance in every detail.')}
            </p>

            {/* Social Media */}
            <div className="flex items-center gap-3 pt-2">

              {socialLinks.map(({ name, icon: Icon, href }) => (
                <a
                  key={name}
                  href={href}
                  aria-label={name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[#c6a17e] transition-all duration-300 hover:border-[#c6a17e] hover:bg-[#a77b55] hover:text-white"
                >
                  <Icon size={17} strokeWidth={1.6} />
                </a>
              ))}

            </div>

          </div>

          {/* Contact Information */}
          <div>

            <div className="mb-7">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c6a17e]">
                {t('Find Us')}
              </p>

              <h4 className="font-serif text-xl font-semibold text-white">
                {t('Contact Information')}
              </h4>
            </div>

            <ul className="space-y-6">

              <li className="flex items-start gap-4">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5">
                  <MapPin
                    size={17}
                    className="text-[#c6a17e]"
                  />
                </div>

                <div>
                  <p className="mb-1 text-xs font-medium text-white">
                    {t('Our Location')}
                  </p>

                  <p className="text-sm leading-6 text-[#b9aea4]">
                    ደብረማርቆስ ምንጣፍ ተራ ሱቅ ቁጥር 27
                  </p>
                </div>

              </li>

              <li className="flex items-center gap-4">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5">
                  <Phone
                    size={17}
                    className="text-[#c6a17e]"
                  />
                </div>

                <div>
                  <p className="mb-1 text-xs font-medium text-white">
                    {t('Phone Number')}
                  </p>

                  <a
                    href="tel:0900924448"
                    className="text-sm text-[#b9aea4] transition-colors hover:text-[#d4b18e]"
                  >
                    0900924448
                  </a>
                </div>

              </li>

              <li className="flex items-center gap-4">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5">
                  <Mail
                    size={17}
                    className="text-[#c6a17e]"
                  />
                </div>

                <div className="min-w-0">
                  <p className="mb-1 text-xs font-medium text-white">
                    {t('Email Address')}
                  </p>

                  <a
                    href="mailto:mihiretmelake990@gmail.com"
                    className="break-all text-sm text-[#b9aea4] transition-colors hover:text-[#d4b18e]"
                  >
                    mihiretmelake990@gmail.com
                  </a>
                </div>

              </li>

            </ul>

          </div>

          {/* Quick Contact */}
          <div>

            <div className="mb-7">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c6a17e]">
                {t('Customer Care')}
              </p>

              <h4 className="font-serif text-xl font-semibold text-white">
                {t('We Are Here For You')}
              </h4>
            </div>

            <p className="mb-6 max-w-sm text-sm leading-7 text-[#b9aea4]">
              {t('Have questions about our products, orders, or services? Our team is ready to help you enjoy a better shopping experience.')}
            </p>

            <Link
              to="/messages"
              className="group inline-flex items-center gap-3 rounded-full border border-[#b38b68]/50 bg-[#a77b55]/10 px-6 py-3 text-sm font-medium text-[#d4b18e] transition-all duration-300 hover:border-[#c6a17e] hover:bg-[#a77b55] hover:text-white"
            >
              <Mail size={16} />

              {t('Send Us a Message')}

              <ArrowUpRight
                size={15}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>

            <div className="mt-8 border-l border-[#a77b55]/50 pl-4">
              <p className="font-serif text-lg italic text-[#d4b18e]">
                {t('Beauty in every detail.')}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#93877e]">
                Melake Mihiret Cosmetics
              </p>
            </div>

          </div>

        </div>

        {/* Bottom Footer */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-7 text-center sm:flex-row sm:text-left">

          <p className="text-xs leading-6 text-[#a99e94]">
            © {new Date().getFullYear()} Melake Mihiret Cosmetics.
            {t('All rights reserved.')}
          </p>

          <p className="text-[10px] uppercase tracking-[0.2em] text-[#a99e94]">
            {t('Crafted with care · Designed for beauty')}
          </p>

        </div>

      </div>

    </footer>
  );
}
