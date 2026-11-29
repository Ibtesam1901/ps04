import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Modal } from '../components/ui/Modal';
import {
  ArrowRight,
  Play,
  Lock,
  Layers,
  Zap,
  ShieldCheck,
  FileText,
  User,
  Fingerprint,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('Home');

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Features', href: '#features' },
    { label: 'Applications', href: '#applications' },
    { label: 'Security', href: '#security' },
    { label: 'About', href: '#about' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF5E4] text-[#252823] overflow-x-hidden relative">
      {/* Subtle organic background shapes matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-[62%] h-[680px] bg-gradient-to-bl from-[#E8E4D8]/65 via-[#F3EEDB]/40 to-transparent rounded-bl-[160px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FFF8DF]/70 blur-3xl"
      />

      {/* Top Navigation */}
      <header className="relative z-30 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between">
        <Link to="/" className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Center Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {navLinks.map((item) => {
            const isActive = activeNav === item.label;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setActiveNav(item.label)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#E8E4D8] text-[#252823]'
                    : 'text-[#5A5E55] hover:text-[#252823] hover:bg-[#E8E4D8]/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <Link
              to="/app/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-[13px] font-medium shadow-sm transition-all"
            >
              <span>Open Vault</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/auth/login"
                className="text-[13px] font-medium text-[#252823] hover:text-[#1E3A2E] px-3 py-2 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/auth/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-[13px] font-medium shadow-sm hover:shadow-md transition-all"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-xl text-[#252823] hover:bg-[#E8E4D8]/60 transition-colors"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden relative z-30 mx-5 mb-4 p-4 rounded-2xl bg-[#FFFDF7] border border-[#E2DDD0] shadow-editorial space-y-2 animate-fade-in-up">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={() => {
                setActiveNav(item.label);
                setMobileMenuOpen(false);
              }}
              className="block px-3.5 py-2 rounded-xl text-sm font-medium text-[#252823] hover:bg-[#F3EEDB]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 mt-2 border-t border-[#E2DDD0] flex items-center gap-2.5">
            <Link
              to="/auth/login"
              className="flex-1 text-center py-2.5 rounded-full border border-[#D7D1C0] text-xs font-medium text-[#252823]"
            >
              Sign In
            </Link>
            <Link
              to="/auth/register"
              className="flex-1 text-center py-2.5 rounded-full bg-[#1E3A2E] text-xs font-medium text-[#FFFDF7]"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <main id="home" className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-14 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6 animate-fade-in-up">
            <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#5A5E55]">
              UNIFIED DIGITAL IDENTITY
            </p>

            <h1 className="font-serif text-[44px] sm:text-[54px] lg:text-[62px] leading-[1.06] font-medium text-[#252823] tracking-tight">
              Your Identity.
              <br />
              Your Data.
              <br />
              <span className="italic text-[#1E3A2E]">Your Control.</span>
            </h1>

            <p className="text-sm sm:text-[15px] text-[#5A5E55] max-w-[460px] leading-relaxed">
              A secure, reusable identity and document vault that lets you store, share, and manage
              your personal information — with full transparency and consent.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={user ? '/app/dashboard' : '/auth/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-[13px] font-medium shadow-sm hover:shadow-md transition-all"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FFFDF7]/85 hover:bg-[#FFFDF7] border border-[#D8D2C2] text-[#252823] text-[13px] font-medium transition-all cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full border border-[#252823]/40 flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
                <span>Watch Demo</span>
              </button>
            </div>

            {/* Three Minimal Feature Indicators */}
            <div className="pt-8 mt-4 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-[#E2DDD0]/70">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EFEAD8] border border-[#E2DDD0] flex items-center justify-center text-[#1E3A2E] shrink-0">
                  <Lock className="w-4 h-4 stroke-[1.75]" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#252823]">Secure Storage</h3>
                  <p className="text-[11px] text-[#5A5E55] mt-0.5">Your data, encrypted</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EFEAD8] border border-[#E2DDD0] flex items-center justify-center text-[#1E3A2E] shrink-0">
                  <Layers className="w-4 h-4 stroke-[1.75]" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#252823]">Granular Consent</h3>
                  <p className="text-[11px] text-[#5A5E55] mt-0.5">Share only what you choose</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EFEAD8] border border-[#E2DDD0] flex items-center justify-center text-[#1E3A2E] shrink-0">
                  <Zap className="w-4 h-4 stroke-[1.75]" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#252823]">Reusable Identity</h3>
                  <p className="text-[11px] text-[#5A5E55] mt-0.5">Use once, apply everywhere</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Floating 3D Digital Identity Card Composition */}
          <div className="lg:col-span-6 flex items-center justify-center relative py-8 lg:py-4">
            <div className="relative w-full max-w-[460px] h-[360px] sm:h-[400px] flex items-center justify-center">
              {/* Subtle orbital ring */}
              <div
                aria-hidden="true"
                className="absolute w-[390px] h-[190px] rounded-[100%] border border-[#FFFDF7]/80 rotate-[-12deg] pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute w-[340px] h-[160px] rounded-[100%] border border-[#C7CBB8]/50 rotate-[8deg] pointer-events-none"
              />

              {/* Stone Pedestal Shadow */}
              <div
                aria-hidden="true"
                className="absolute bottom-2 w-72 sm:w-80 h-14 rounded-[100%] bg-gradient-to-b from-[#DDD7C5] to-[#C8C1AE] opacity-75 blur-[1px] shadow-xl"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-7 w-56 h-6 rounded-[100%] bg-[#1E3A2E]/20 blur-md"
              />

              {/* Back Translucent Document Card 1 */}
              <div
                aria-hidden="true"
                className="absolute top-6 left-12 sm:left-16 w-44 h-52 rounded-2xl bg-[#F3EEDB]/80 backdrop-blur-md border border-[#FFFDF7]/90 shadow-editorial -rotate-6 animate-float-reverse p-4 flex flex-col justify-between"
              >
                <div className="w-9 h-9 rounded-xl bg-[#E8E4D8] flex items-center justify-center text-[#5A5E55]">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="space-y-2 opacity-60">
                  <div className="h-2 w-24 rounded-full bg-[#C7CBB8]" />
                  <div className="h-2 w-16 rounded-full bg-[#D8D3C2]" />
                </div>
              </div>

              {/* Back Translucent Document Card 2 */}
              <div
                aria-hidden="true"
                className="absolute bottom-14 left-8 sm:left-10 w-48 h-28 rounded-2xl bg-[#EAE5D5]/75 backdrop-blur-md border border-[#FFFDF7]/80 shadow-card rotate-3 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-[#C7CBB8]/60" />
                  <div className="h-2 w-20 rounded-full bg-[#C7CBB8]/70" />
                </div>
              </div>

              {/* Main Floating Deep Forest Green Digital Identity Card */}
              <div className="relative z-10 w-[290px] sm:w-[330px] h-[190px] sm:h-[205px] rounded-2xl bg-gradient-to-br from-[#2A4D3E] via-[#1E3A2E] to-[#13261E] border border-[#FFFDF7]/25 shadow-floating p-5 sm:p-6 text-[#FFFDF7] animate-float-slow hover:scale-[1.02] transition-transform duration-500">
                {/* Subtle card sheen */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-transparent via-white/5 to-white/15 pointer-events-none"
                />

                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#C7CBB8]" />
                      <span className="text-[11px] uppercase tracking-[0.18em] text-[#E8E4D8]/90 font-medium">
                        Digital Identity
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#E8E4D8] border border-white/15">
                      Verified
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 my-auto">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-[#FFF8DF]">
                        <User className="w-6 h-6 stroke-[1.6]" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-2.5 w-28 rounded-full bg-white/75" />
                        <div className="h-2 w-20 rounded-full bg-white/35" />
                        <div className="h-2 w-24 rounded-full bg-white/25" />
                      </div>
                    </div>

                    <Fingerprint className="w-12 h-12 text-[#C7CBB8]/45 stroke-[1.2]" />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#C7CBB8]/80 font-mono">
                    <span>SOVEREIGN • AES-256</span>
                    <span>FS-PS04</span>
                  </div>
                </div>

                {/* Floating Translucent Lock Badge */}
                <div className="absolute -bottom-5 -right-4 w-14 h-14 rounded-2xl bg-[#F6F2E4]/90 backdrop-blur-md border border-[#FFFDF7] shadow-editorial flex items-center justify-center text-[#1E3A2E]">
                  <Lock className="w-6 h-6 stroke-[1.75]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Restrained Editorial Feature Sections for Navigation Anchors */}
        <section id="features" className="mt-20 pt-14 border-t border-[#E2DDD0]">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-[#5A5E55]">
              CORE CAPABILITIES
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#252823] mt-2">
              Designed for sovereignty and selective disclosure.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-6 shadow-card">
              <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-lg font-medium text-[#252823]">Private Document Vault</h3>
              <p className="text-xs sm:text-sm text-[#5A5E55] mt-2 leading-relaxed">
                Store transcripts, identity cards, and certificates in private bucket storage. No
                public URLs are ever exposed.
              </p>
            </div>

            <div id="applications" className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-6 shadow-card">
              <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center mb-4">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-lg font-medium text-[#252823]">Instant Form Autofill</h3>
              <p className="text-xs sm:text-sm text-[#5A5E55] mt-2 leading-relaxed">
                Connect your vault to scholarship and internship portals with one-click verified
                profile and document transfer.
              </p>
            </div>

            <div id="security" className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl p-6 shadow-card">
              <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-lg font-medium text-[#252823]">Revocation & Purge</h3>
              <p className="text-xs sm:text-sm text-[#5A5E55] mt-2 leading-relaxed">
                Revoking consent blocks API access immediately and dispatches signed HMAC-SHA256
                deletion webhooks to recipients.
              </p>
            </div>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer
          id="about"
          className="mt-20 pt-8 border-t border-[#E2DDD0] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A5E55]"
        >
          <BrandLogo size="sm" />
          <p>FS-PS04 — Unified Digital Identity & Document Vault. Synthetic Demo Environment.</p>
        </footer>
      </main>

      {/* Watch Demo Modal */}
      <Modal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="How Identity Vault Works"
        subtitle="End-to-end sovereign identity and consent lifecycle"
        icon={<ShieldCheck className="w-4 h-4" />}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs sm:text-sm text-[#5A5E55]">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EEDB]/70 border border-[#E2DDD0]">
            <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#252823] block">1. Build Your Vault Once</span>
              Save your personal/academic profile and upload verified documents into private storage.
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EEDB]/70 border border-[#E2DDD0]">
            <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#252823] block">2. Grant Selective Consent</span>
              Choose exact fields, documents, and expiration when an external portal requests access.
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EEDB]/70 border border-[#E2DDD0]">
            <CheckCircle2 className="w-4 h-4 text-[#1E3A2E] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#252823] block">3. Revoke & Verify Deletion</span>
              Revoke anytime to block access immediately and trigger verified recipient data purge.
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <Link
              to="/auth/login"
              className="px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-xs font-medium"
            >
              Try Live Demo
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
};
