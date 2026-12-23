export type TeamGroup = 'leadership' | 'managers' | 'staff';

export interface TeamMember {
  id: string;
  group: TeamGroup;
  badge: string;
  name: string;
  role: string;
  image?: string;
  isPortrait?: boolean;
  bio: string;
}

/**
 * People behind MSP FURNITURES.
 * Add real names and portrait image paths (e.g. '/images/team-member.jpg') for Co-Founder,
 * Managers, and Staff anytime; empty image strings render an empty portrait frame.
 */
export const TEAM_MEMBERS: TeamMember[] = [
  // 1–2. Leadership (Founder & Co-Founder rendered together in one horizontal row)
  {
    id: 'founder-shaik-mubeen-ahmed',
    group: 'leadership',
    badge: 'Founder',
    name: 'Shaik Mubeen Ahmed',
    role: 'Founder & CEO',
    image: '/images/founder-portrait.jpg',
    isPortrait: true,
    bio: 'Leads MSP FURNITURES with a focus on honest solid-timber construction, personalized client consultations, and lasting everyday comfort.',
  },
  {
    id: 'co-founder',
    group: 'leadership',
    badge: 'Co-Founder',
    name: 'Co-Founder — MSP FURNITURES',
    role: 'Co-Founder · Design & Showroom Direction',
    image: '',
    isPortrait: true,
    bio: 'Shapes showroom curation, proportion harmony, and customized spatial solutions across living, dining, and bedroom collections.',
  },

  // 3–8. Managers (6 Managers stacked in next row/tier below)
  {
    id: 'manager-1',
    group: 'managers',
    badge: 'Manager',
    name: 'Showroom Manager',
    role: 'Showroom & Client Consultation',
    image: '',
    isPortrait: true,
    bio: 'Guides families through wood finishes, custom room sizing, and transparent pricing.',
  },
  {
    id: 'manager-2',
    group: 'managers',
    badge: 'Manager',
    name: 'Workshop Manager',
    role: 'Timber & Joinery Operations',
    image: '',
    isPortrait: true,
    bio: 'Coordinates daily carpentry workflows, artisan schedules, and build timelines.',
  },
  {
    id: 'manager-3',
    group: 'managers',
    badge: 'Manager',
    name: 'Quality Control Manager',
    role: 'Inspection & Final Finishing',
    image: '',
    isPortrait: true,
    bio: 'Verifies structural strength, surface smoothness, and hardware fitment prior to dispatch.',
  },
  {
    id: 'manager-4',
    group: 'managers',
    badge: 'Manager',
    name: 'Custom Orders Manager',
    role: 'Bespoke Specifications & Quotes',
    image: '',
    isPortrait: true,
    bio: 'Translates custom floor plans, WhatsApp briefs, and customer drawings into workshop specs.',
  },
  {
    id: 'manager-5',
    group: 'managers',
    badge: 'Manager',
    name: 'Procurement & Timber Manager',
    role: 'Seasoned Hardwood Sourcing',
    image: '',
    isPortrait: true,
    bio: 'Selects seasoned teakwood planks, veneers, and durable hardware fittings.',
  },
  {
    id: 'manager-6',
    group: 'managers',
    badge: 'Manager',
    name: 'Delivery & Logistics Manager',
    role: 'Packaging, Transit & Setup',
    image: '',
    isPortrait: true,
    bio: 'Oversees safe protective transit and scheduled on-site home installation.',
  },

  // 9–16. Staff Members (8 Staff rendered below Managers)
  {
    id: 'staff-1',
    group: 'staff',
    badge: 'Staff',
    name: 'Master Teakwood Carpenter',
    role: 'Solid Wood Joinery Artisan',
    image: '',
    isPortrait: true,
    bio: 'Shapes primary hardwood frames and mortise-and-tenon joints.',
  },
  {
    id: 'staff-2',
    group: 'staff',
    badge: 'Staff',
    name: 'Sofa & Takht Frame Maker',
    role: 'Living Room Seating Craft',
    image: '',
    isPortrait: true,
    bio: 'Builds handcrafted sofas, takhts, divans, and sculpted armrests.',
  },
  {
    id: 'staff-3',
    group: 'staff',
    badge: 'Staff',
    name: 'Wardrobe & Cupboard Artisan',
    role: 'Cabinetry & Storage Craft',
    image: '',
    isPortrait: true,
    bio: 'Assembles fluted wardrobes, cupboards, and precision internal shelving.',
  },
  {
    id: 'staff-4',
    group: 'staff',
    badge: 'Staff',
    name: 'Dining & Table Artisan',
    role: 'Beds, Tables & Chairs Craft',
    image: '',
    isPortrait: true,
    bio: 'Crafts dining suites, study desks, teapoys, and bed headboards.',
  },
  {
    id: 'staff-5',
    group: 'staff',
    badge: 'Staff',
    name: 'Wood Polishing Specialist',
    role: 'Natural & Walnut Finishes',
    image: '',
    isPortrait: true,
    bio: 'Applies hand-rubbed satin, natural teak, and warm walnut stains.',
  },
  {
    id: 'staff-6',
    group: 'staff',
    badge: 'Staff',
    name: 'Upholstery & Cushion Specialist',
    role: 'Fabric & Comfort Fitment',
    image: '',
    isPortrait: true,
    bio: 'Tailors breathable linen upholstery and supportive foam cushions.',
  },
  {
    id: 'staff-7',
    group: 'staff',
    badge: 'Staff',
    name: 'Showroom Assistant',
    role: 'Customer Walkthrough Support',
    image: '',
    isPortrait: true,
    bio: 'Helps visitors compare wood grains, dimensions, and sample finishes.',
  },
  {
    id: 'staff-8',
    group: 'staff',
    badge: 'Staff',
    name: 'Home Setup Technician',
    role: 'Delivery & Installation Staff',
    image: '',
    isPortrait: true,
    bio: 'Handles careful unpacking, leveling, and final placement at home.',
  },
];
