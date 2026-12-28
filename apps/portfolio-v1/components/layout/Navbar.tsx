'use client';

import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-scroll';
import NextLink from 'next/link';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(true);
  }, []);

  const navLinks = [{ name: 'Blogs', to: '/blogs', type: 'link' }];

  return (
    <nav
      className={`fixed top-4 left-4 right-4 z-50 bg-white/60 dark:bg-black/60 backdrop-blur-md border border-black/10 dark:border-white/10 shadow-md rounded-xl ${loaded ? 'loaded' : ''}`}
      style={{
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.05)',
        transition: 'box-shadow 0.3s ease',
      }}
    >
      <div className={`container mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-300 ${loaded ? 'blur-none' : 'blur-[2px]'}`}>
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div
            className="text-black dark:text-white text-xl font-bold tracking-widest cursor-pointer select-none"
            onClick={() => scrollTo(0, 0)}
          >
            SR3X0R
          </div>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center space-x-4 lg:space-x-8">
            {navLinks.map((link) => (
              <div key={link.name}>
                {link.type === 'scroll' ? (
                  <Link
                    to={link.to}
                    smooth={true}
                    duration={500}
                    offset={-30}
                    className="text-black dark:text-white hover:text-gray-600 dark:hover:text-gray-300 text-md font-medium tracking-wide transition-colors cursor-pointer relative group"
                    onClick={() => setIsOpen(false)}
                    aria-label={`Scroll to ${link.name}`}
                  >
                    {link.name}
                    <span
                      className="absolute -bottom-1 left-0 w-0 h-0.5 bg-black dark:bg-white group-hover:w-full"
                      style={{ transition: 'width 0.3s' }}
                    />
                  </Link>
                ) : (
                  <NextLink
                    href={link.to}
                    className="text-black dark:text-white hover:text-gray-600 dark:hover:text-gray-300 text-md font-medium tracking-wide transition-colors relative group"
                    aria-label={`Go to ${link.name} page`}
                  >
                    {link.name}
                    <span
                      className="absolute -bottom-1 left-0 w-0 h-0.5 bg-black dark:bg-white group-hover:w-full"
                      style={{ transition: 'width 0.3s' }}
                    />
                  </NextLink>
                )}
              </div>
            ))}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-black dark:text-white focus:outline-none"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden flex flex-col items-start px-4 pb-4 space-y-3">
            {navLinks.map((link) =>
              link.type === 'scroll' ? (
                <Link
                  key={link.name}
                  to={link.to}
                  smooth={true}
                  duration={500}
                  offset={-30}
                  className="text-black dark:text-white hover:text-gray-600 dark:hover:text-gray-300 text-base font-medium tracking-wide transition-colors cursor-pointer"
                  onClick={() => setIsOpen(false)}
                  aria-label={`Scroll to ${link.name}`}
                >
                  {link.name}
                </Link>
              ) : (
                <NextLink
                  key={link.name}
                  href={link.to}
                  className="text-black dark:text-white hover:text-gray-600 dark:hover:text-gray-300 text-base font-medium tracking-wide transition-colors"
                  onClick={() => setIsOpen(false)}
                  aria-label={`Go to ${link.name} page`}
                >
                  {link.name}
                </NextLink>
              )
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
