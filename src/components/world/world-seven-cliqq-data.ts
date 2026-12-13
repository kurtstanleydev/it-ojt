import { Gamepad2, Receipt, Smartphone, Wallet } from "lucide-react";
import type { StoreCliqqSlip } from "@/lib/world/store-experience";

export type CliqqStep = "home" | "provider" | "input" | "confirm" | "slip";

export interface CliqqProvider {
  readonly id: string;
  readonly name: string;
  readonly tag: string;
  readonly color: string;
  readonly presets: ReadonlyArray<{ label: string; amount: number }>;
  readonly fieldLabel: string;
  readonly defaultAccount: string;
}

export interface PrintedSlipMeta {
  readonly providerName: string;
  readonly account: string;
  readonly label: string;
  readonly amount: number;
  readonly service: StoreCliqqSlip["service"];
}

export const CLIQQ_SERVICES: ReadonlyArray<{
  service: StoreCliqqSlip["service"];
  title: string;
  sub: string;
  color: string;
  icon: typeof Receipt;
}> = [
  {
    service: "Bills Payment",
    title: "Pay Bills",
    sub: "Meralco · PLDT · Water",
    color: "bg-[#F48120] text-white",
    icon: Receipt,
  },
  {
    service: "E-Load",
    title: "Buy Load",
    sub: "Globe · Smart · DITO",
    color: "bg-[#008163] text-white",
    icon: Smartphone,
  },
  {
    service: "GCash Cash-In",
    title: "Add e-Money",
    sub: "GCash · Maya · Coins",
    color: "bg-[#0284C7] text-white",
    icon: Wallet,
  },
  {
    service: "E-Pins",
    title: "E-Pins",
    sub: "MLBB · Valorant · Steam",
    color: "bg-[#7C3AED] text-white",
    icon: Gamepad2,
  },
];

export const PROVIDERS_BY_SERVICE: Record<
  StoreCliqqSlip["service"],
  readonly CliqqProvider[]
> = {
  "Bills Payment": [
    {
      id: "meralco",
      name: "Meralco",
      tag: "Electric Utility",
      color: "bg-[#F48120]",
      fieldLabel: "10-Digit CAN / Account Number",
      defaultAccount: "1048920144",
      presets: [
        { label: "Partial Electric Bill", amount: 450 },
        { label: "Dorm Share Bill", amount: 850 },
        { label: "Full Monthly Bill", amount: 1450 },
      ],
    },
    {
      id: "pldt",
      name: "PLDT Home Fiber",
      tag: "Broadband",
      color: "bg-[#EE2526]",
      fieldLabel: "Account Number",
      defaultAccount: "0288123490",
      presets: [
        { label: "Fiber Plan 1299", amount: 650 },
        { label: "Fiber Plan 1699", amount: 950 },
      ],
    },
    {
      id: "maynilad",
      name: "Maynilad Water",
      tag: "Water Utility",
      color: "bg-[#0284C7]",
      fieldLabel: "Contract Account No.",
      defaultAccount: "4409182736",
      presets: [
        { label: "Monthly Water Bill", amount: 320 },
        { label: "Shared Utility Bill", amount: 580 },
      ],
    },
    {
      id: "converge",
      name: "Converge ICT",
      tag: "Fiber Internet",
      color: "bg-[#008163]",
      fieldLabel: "13-Digit Account Number",
      defaultAccount: "1234567890123",
      presets: [
        { label: "FiberX Share", amount: 500 },
        { label: "Monthly FiberX", amount: 750 },
      ],
    },
  ],
  "E-Load": [
    {
      id: "globe",
      name: "Globe / TM",
      tag: "Prepaid & Go+ Promos",
      color: "bg-[#0055A5]",
      fieldLabel: "11-Digit Mobile Number",
      defaultAccount: "09175550192",
      presets: [
        { label: "Regular Load 50", amount: 50 },
        { label: "Go+99 (8GB + Unli)", amount: 99 },
        { label: "Go+149 Data Pack", amount: 149 },
      ],
    },
    {
      id: "smart",
      name: "Smart / TNT",
      tag: "Power All & Giga",
      color: "bg-[#008163]",
      fieldLabel: "11-Digit Mobile Number",
      defaultAccount: "09198882341",
      presets: [
        { label: "Regular Load 50", amount: 50 },
        { label: "Power All 99", amount: 99 },
        { label: "Magic Data 199", amount: 199 },
      ],
    },
    {
      id: "dito",
      name: "DITO Telecommunity",
      tag: "Level-Up High Speed",
      color: "bg-[#DC2626]",
      fieldLabel: "11-Digit Mobile Number",
      defaultAccount: "09914440812",
      presets: [
        { label: "Level-Up 99 (7GB)", amount: 99 },
        { label: "Level-Up 199 (16GB)", amount: 199 },
      ],
    },
  ],
  "GCash Cash-In": [
    {
      id: "gcash",
      name: "GCash",
      tag: "Barcode Cash-In",
      color: "bg-[#007DFE]",
      fieldLabel: "11-Digit GCash Mobile Number",
      defaultAccount: "09175550192",
      presets: [
        { label: "Cash-In ₱100", amount: 100 },
        { label: "Cash-In ₱200", amount: 200 },
        { label: "Cash-In ₱500", amount: 500 },
        { label: "Cash-In ₱1,000", amount: 1000 },
      ],
    },
    {
      id: "maya",
      name: "Maya Wallet",
      tag: "Instant Top-Up",
      color: "bg-[#00B14F]",
      fieldLabel: "11-Digit Maya Mobile Number",
      defaultAccount: "09187774420",
      presets: [
        { label: "Cash-In ₱200", amount: 200 },
        { label: "Cash-In ₱500", amount: 500 },
      ],
    },
    {
      id: "coins",
      name: "Coins.ph",
      tag: "E-Wallet Cash-In",
      color: "bg-[#1D4ED8]",
      fieldLabel: "Registered Mobile Number",
      defaultAccount: "09175550192",
      presets: [
        { label: "Cash-In ₱200", amount: 200 },
        { label: "Cash-In ₱500", amount: 500 },
      ],
    },
  ],
  "E-Pins": [
    {
      id: "mlbb",
      name: "Mobile Legends",
      tag: "Diamonds PIN",
      color: "bg-[#2563EB]",
      fieldLabel: "Mobile No. (for SMS PIN)",
      defaultAccount: "09175550192",
      presets: [
        { label: "112 Diamonds", amount: 100 },
        { label: "284 Diamonds", amount: 250 },
        { label: "570 Diamonds", amount: 500 },
      ],
    },
    {
      id: "valorant",
      name: "Valorant Points",
      tag: "Riot PIN PH",
      color: "bg-[#E11D48]",
      fieldLabel: "Mobile No. (for SMS PIN)",
      defaultAccount: "09175550192",
      presets: [
        { label: "475 VP Code", amount: 199 },
        { label: "1000 VP Code", amount: 399 },
      ],
    },
    {
      id: "steam",
      name: "Steam Wallet PH",
      tag: "Digital Code",
      color: "bg-[#1E293B]",
      fieldLabel: "Mobile No. (for SMS PIN)",
      defaultAccount: "09175550192",
      presets: [
        { label: "Steam ₱100", amount: 100 },
        { label: "Steam ₱250", amount: 250 },
        { label: "Steam ₱500", amount: 500 },
      ],
    },
  ],
};

export const CLIQQ_FEATURED_PICKS = [
  "sev-sisig",
  "sev-siopao-asado",
  "sev-slurpee-cup",
  "sev-citycafe-fv",
] as const;
