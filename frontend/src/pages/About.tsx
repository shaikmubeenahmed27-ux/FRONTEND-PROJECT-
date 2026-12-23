import { Link } from 'react-router-dom';
import { ArrowRight, User, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { TEAM_MEMBERS, type TeamMember } from '../config/team';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { LUXURY_EASE, TiltCard } from '../components/MotionPrimitives';

function TeamMemberCard({ member, idx }: { member: TeamMember; idx: number }) {
  const prefersReducedMotion = useReducedMotion();
  const hasImage = Boolean(member.image && member.image.trim().length > 0);

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{
        duration: 0.35,
        delay: Math.min(idx * 0.04, 0.2),
        ease: LUXURY_EASE,
      }}
      className="h-full"
    >
      <TiltCard
        maxTilt={3}
        className="group h-full bg-white rounded-2xl border border-[#E5D5C1] shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden flex flex-col"
      >
        <div className="relative aspect-[10/11] w-full overflow-hidden bg-[#F3E2CD]/45 border-b border-[#E5D5C1]/60">
          {hasImage ? (
            <img
              src={member.image}
              alt={`${member.name} — ${member.role}`}
              loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                member.isPortrait ? 'object-top' : 'object-center'
              }`}
            />
          ) : (
            <div
              aria-label={`${member.name} photo placeholder`}
              className="w-full h-full flex items-center justify-center bg-[#F4E9D8]"
            >
              <div className="w-20 h-20 rounded-full border border-dashed border-[#CBB08E] bg-[#FAF4EC]/75 flex items-center justify-center">
                <User className="w-9 h-9 text-[#967848]/60 stroke-[1.35]" aria-hidden="true" />
              </div>
            </div>
          )}

          <span
            className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider shadow-sm ${
              member.group === 'leadership'
                ? 'bg-[#3B2213]/90 text-[#F5DFB8] border border-[#E7BA72]/40'
                : member.group === 'managers'
                  ? 'bg-[#FAF4EC]/95 text-[#5B3826] border border-[#D4B894]'
                  : 'bg-white/95 text-[#2E1B10] border border-[#E5D5C1]'
            }`}
          >
            {member.badge}
          </span>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-center">
          <h3 className="font-display text-xl font-semibold text-[#2E1B10] leading-snug">
            {member.name}
          </h3>
          <p className="text-xs font-medium text-[#845326] mt-1">{member.role}</p>
        </div>
      </TiltCard>
    </motion.div>
  );
}

export function About() {
  const prefersReducedMotion = useReducedMotion();

  const leadershipMembers = TEAM_MEMBERS.filter((m) => m.group === 'leadership');
  const managerMembers = TEAM_MEMBERS.filter((m) => m.group === 'managers');
  const staffMembers = TEAM_MEMBERS.filter((m) => m.group === 'staff');

  return (
    <div className="bg-[#FAF4EC]">
      <SeoHead
        title="About Us"
        description="Meet the people behind MSP FURNITURES — Founder, Co-Founder, Managers, and Workshop Staff crafting solid wooden furniture."
      />

      {/* The People Behind MSP FURNITURES */}
      <section className="pt-10 sm:pt-14 pb-10 sm:pb-14 bg-[#FAF4EC]">
        <div className="editorial-container space-y-12">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: LUXURY_EASE }}
          >
            <h1 className="inline-flex items-center gap-2 font-display text-3xl sm:text-4xl font-semibold text-[#2E1B10]">
              <Users className="w-6 h-6 text-[#845326]" aria-hidden="true" />
              <span>The People Behind MSP</span>
            </h1>
          </motion.div>

          {/* Tier 1: Founder & Co-Founder (left-aligned heading row, centered side-by-side cards) */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#2E1B10]">
                Founder &amp; Co-Founder
              </h2>
              <span className="text-xs font-medium text-[#845326]">
                {leadershipMembers.length} Leaders
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
              {leadershipMembers.map((member, idx) => (
                <TeamMemberCard key={member.id} member={member} idx={idx} />
              ))}
            </div>
          </div>

          {/* Tier 2: 6 Managers below Leadership */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#2E1B10]">
                Management Team
              </h2>
              <span className="text-xs font-medium text-[#845326]">
                {managerMembers.length} Managers
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {managerMembers.map((member, idx) => (
                <TeamMemberCard key={member.id} member={member} idx={idx} />
              ))}
            </div>
          </div>

          {/* Tier 3: 8 Staff Members below Managers */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#2E1B10]">
                Workshop &amp; Showroom Staff
              </h2>
              <span className="text-xs font-medium text-[#845326]">
                {staffMembers.length} Staff Members
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {staffMembers.map((member, idx) => (
                <TeamMemberCard key={member.id} member={member} idx={idx} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Custom Furniture Solutions CTA (matching #FAF4EC page canvas cleanly) */}
      <section className="py-10 sm:py-14 bg-[#FAF4EC]">
        <div className="editorial-container">
          <div className="bg-[#F3E2CD] border border-[#E5D5C1] rounded-3xl p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-card">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#845326]">
                Custom Furniture Solutions
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2E1B10]">
                Designed Around Your Room &amp; Vision
              </h2>
              <p className="font-editorial text-sm sm:text-base text-[#432E21]/85 leading-relaxed">
                Need a takht sized for a specific alcove, a wardrobe customized to ceiling height,
                or a coordinated dining and sofa suite? Share your measurements or inspiration image
                and let us craft it with care.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-4">
              <Link
                to="/custom-furniture"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#4E2C18] hover:bg-[#361D0F] text-[#FAF5EE] font-semibold text-sm transition-colors shadow-soft"
              >
                <span>Request Custom Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <WhatsAppButton
                message="Hello MSP FURNITURES, I would like to learn more about your custom wooden furniture options."
                label="Chat on WhatsApp"
                variant="outline"
                size="lg"
                className="rounded-full bg-white hover:bg-[#FAF4EC] border-[#D4B894] text-[#2E1B10]"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
