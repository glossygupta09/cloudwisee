/**
 * Cloud Computing Syllabus Integration (Units 1, 2 & 3)
 * Connects theoretical concepts directly to working CloudWise features.
 */

export interface SyllabusConcept {
  id: string;
  name: string;
  definition: string;
  importance: string;
  cloudWiseImplementation: string;
  realWorldExample: string;
  tryLink: string;
  tryLabel: string;
}

export interface SyllabusUnit {
  unit: string;
  title: string;
  summary: string;
  accentColor: string;
  concepts: SyllabusConcept[];
}

export const SYLLABUS_UNITS: readonly SyllabusUnit[] = [
  {
    unit: "Unit 1",
    title: "Cloud Computing Fundamentals & Characteristics",
    summary:
      "Core NIST cloud characteristics and virtualization principles demonstrated through dynamic workload sizing and elasticity simulation.",
    accentColor: "from-blue-600 to-indigo-600",
    concepts: [
      {
        id: "on-demand-self-service",
        name: "On-Demand Self-Service",
        definition:
          "Users can provision compute, storage, and networking resources automatically without human interaction with the service provider.",
        importance:
          "Cuts provisioning lead time from weeks of hardware procurement down to seconds.",
        cloudWiseImplementation:
          "In the Workload Configurator, entering requirements immediately calculates and sizes virtual machines and PaaS instances via POST /api/estimate.",
        realWorldExample:
          "Launching a new college portal VM or staging database automatically from a web console before exam registration day.",
        tryLink: "/analyze",
        tryLabel: "Try Configurator",
      },
      {
        id: "broad-network-access",
        name: "Broad Network Access",
        definition:
          "Capabilities are available over the network and accessed through standard mechanisms across laptops, tablets, and mobile phones.",
        importance:
          "Teams and end-users collaborate globally without being tied to an office LAN.",
        cloudWiseImplementation:
          "CloudWise is deployed on Vercel with responsive UI pages and shareable /scenario/[id] links accessible from any modern browser.",
        realWorldExample:
          "Students viewing exam schedules and ERP attendance on smartphones over 4G/5G.",
        tryLink: "/scenarios",
        tryLabel: "View Shareable Scenarios",
      },
      {
        id: "resource-pooling",
        name: "Resource Pooling",
        definition:
          "Provider compute and storage resources are pooled to serve multiple consumers dynamically using a multi-tenant model.",
        importance:
          "Raises physical hardware utilization and lowers per-user cost compared to isolated idle servers.",
        cloudWiseImplementation:
          "Our rate card models shared IaaS VM pools (Small/Medium/Large) and PaaS containers instead of forcing every workload to buy a ₹2,40,000 dedicated server.",
        realWorldExample:
          "Multiple student clubs hosting lightweight portals on the same underlying cloud host pool via isolated VMs.",
        tryLink: "/analyze",
        tryLabel: "Compare Pooled vs Dedicated",
      },
      {
        id: "rapid-elasticity",
        name: "Rapid Elasticity",
        definition:
          "Capabilities can be elastically provisioned and released—often automatically—to scale outward and inward rapidly with demand.",
        importance:
          "Prevents paying for peak capacity 24/7 while keeping latency healthy during sudden spikes.",
        cloudWiseImplementation:
          "The 24-Hour Elasticity Simulator calculates required instances each hour at 70% target utilization, models the 1-hour scale-up delay, and flags exact SLA breach hours.",
        realWorldExample:
          "A food delivery app scaling from 1 instance at 3 AM to 6 instances during dinner rush (7–9 PM).",
        tryLink: "/analyze#elasticity",
        tryLabel: "Open Elasticity Simulator",
      },
      {
        id: "measured-service",
        name: "Measured Service",
        definition:
          "Cloud systems automatically monitor, control, and report resource usage (CPU hours, GB storage, GB egress) transparently.",
        importance:
          "Creates billing accountability so organizations pay strictly for consumed resources.",
        cloudWiseImplementation:
          "Every cost breakdown explicitly separates compute hours, storage GB (₹2/GB), and outgoing data transfer GB (₹5/GB).",
        realWorldExample:
          "Monthly cloud invoices itemizing VM instance-hours, database storage, and outgoing CDN bandwidth.",
        tryLink: "/analyze#costs",
        tryLabel: "Inspect Cost Breakdown",
      },
      {
        id: "scalability-virtualization",
        name: "Scalability & Virtualization",
        definition:
          "Virtualization abstracts physical hardware into isolated VMs/containers, enabling both vertical scaling (larger VM) and horizontal scaling (more instances).",
        importance:
          "Eliminates single-server ceilings and isolates failures between workloads.",
        cloudWiseImplementation:
          "CloudWise compares vertical VM tiers (Small 100 → Medium 200 → Large 400 req/s) AND automatically scales horizontally when peak demand exceeds a single Large VM or 400 req/s server.",
        realWorldExample:
          "Running an e-commerce store on 2× Large VMs behind a load balancer when flash-sale traffic hits 460 req/s.",
        tryLink: "/analyze#costs",
        tryLabel: "View VM Tier Matrix",
      },
    ],
  },
  {
    unit: "Unit 2",
    title: "Cloud Economics & Service Models",
    summary:
      "Comparing IaaS, PaaS, and SaaS responsibility boundaries, pricing mechanics, reserved discounts, and cost optimization.",
    accentColor: "from-indigo-600 to-violet-600",
    concepts: [
      {
        id: "iaas",
        name: "Infrastructure as a Service (IaaS)",
        definition:
          "Provides virtualized compute, storage, and networking while the customer manages the OS, runtime, middleware, and application code.",
        importance:
          "Gives maximum flexibility and OS-level control for custom or legacy workloads.",
        cloudWiseImplementation:
          "Triggered by Rule SVC-01 when OS-level control is required. Modeled using Small (₹4/hr), Medium (₹8/hr), and Large (₹16/hr) VMs.",
        realWorldExample:
          "Hosting a custom Linux ERP backend requiring specific kernel parameters and firewall rules.",
        tryLink: "/how-we-decide",
        tryLabel: "See SVC-01 Rule",
      },
      {
        id: "paas",
        name: "Platform as a Service (PaaS)",
        definition:
          "Delivers a managed runtime environment so developers deploy code while the provider handles OS patching, servers, and scaling.",
        importance:
          "Dramatically lowers DevOps maintenance burden for custom web and API apps.",
        cloudWiseImplementation:
          "Recommended by Rule SVC-03 for custom workloads without OS-level requirements. Modeled at ₹6/hour per 150 req/s instance.",
        realWorldExample:
          "Deploying a Next.js + PostgreSQL hackathon project on Vercel and Neon without SSHing into Linux servers.",
        tryLink: "/how-we-decide",
        tryLabel: "See SVC-03 Rule",
      },
      {
        id: "saas",
        name: "Software as a Service (SaaS)",
        definition:
          "Delivers complete, ready-to-use applications over the browser on a subscription basis with zero infrastructure management.",
        importance:
          "Fastest deployment and lowest operational complexity for standard business functions.",
        cloudWiseImplementation:
          "Recommended by Rule SVC-02 for ready-to-use apps or small predictable teams. Modeled at ₹150/user/month with unlimited traffic.",
        realWorldExample:
          "Using Google Workspace, GitHub, or a turnkey college LMS instead of building and hosting your own servers.",
        tryLink: "/analyze#costs",
        tryLabel: "Compare SaaS Cost",
      },
      {
        id: "payg-vs-reserved",
        name: "Pay-As-You-Go vs Reserved Pricing",
        definition:
          "On-demand bills hourly for active capacity with no commitment; Reserved pricing grants steep discounts (40% here) in exchange for a full 720-hour monthly commitment.",
        importance:
          "Matching base steady traffic to Reserved instances and peak bursts to On-Demand achieves optimal cloud economics.",
        cloudWiseImplementation:
          "CloudWise compares 100% On-Demand, 100% Reserved (40% off × 720 hrs), AND calculates the optimal Mixed Reserved + On-Demand plan.",
        realWorldExample:
          "Reserving 1 base VM for steady 24/7 traffic while auto-scaling 2 extra on-demand VMs only during peak office hours.",
        tryLink: "/analyze#bonus",
        tryLabel: "Open Mixed Plan Optimizer",
      },
      {
        id: "tco-breakeven",
        name: "Total Cost of Ownership (TCO) & Break-Even",
        definition:
          "Compares upfront capital expenditure (CAPEX) of buying servers against recurring operational expenditure (OPEX) of renting cloud infrastructure.",
        importance:
          "Prevents shortsighted decisions based only on sticker price without considering amortization, power, and upkeep.",
        cloudWiseImplementation:
          "Our Break-Even Analyzer plots 60-month cumulative spend of On-Premise (₹2,40,000 upfront + ₹3,000/mo upkeep per server) against all cloud models.",
        realWorldExample:
          "Discovering a startup breaks even on owned hardware only after 38+ months, making cloud far safer during early growth.",
        tryLink: "/analyze#bonus",
        tryLabel: "View Break-Even Chart",
      },
    ],
  },
  {
    unit: "Unit 3",
    title: "Cloud Deployment Models",
    summary:
      "Selecting where workloads live based on data residency, compliance, security perimeter, and shared institutional governance.",
    accentColor: "from-sky-600 to-blue-700",
    concepts: [
      {
        id: "public-cloud",
        name: "Public Cloud",
        definition:
          "Cloud infrastructure provisioned for open use by the general public, owned and operated by a third-party cloud provider.",
        importance:
          "Delivers maximum elasticity, global reach, and zero upfront hardware investment.",
        cloudWiseImplementation:
          "Rule DEP-04 recommends Public Cloud whenever there is no campus-only data restriction or community consortium requirement.",
        realWorldExample:
          "Consumer food-delivery or e-commerce apps hosted on public regions with elastic load balancers.",
        tryLink: "/how-we-decide",
        tryLabel: "See DEP-04 Rule",
      },
      {
        id: "private-cloud",
        name: "Private Cloud",
        definition:
          "Cloud infrastructure provisioned for exclusive use by a single organization, hosted on-premises or in a dedicated facility.",
        importance:
          "Guarantees strict physical data residency, compliance control, and isolation.",
        cloudWiseImplementation:
          "Rule DEP-01 selects Private Cloud when campus-only residency is mandatory and traffic/egress stays manageable inside campus servers.",
        realWorldExample:
          "An engineering college hosting sensitive student records and exam grading databases inside its campus data center.",
        tryLink: "/how-we-decide",
        tryLabel: "See DEP-01 Rule",
      },
      {
        id: "hybrid-cloud",
        name: "Hybrid Cloud",
        definition:
          "A composition of Private and Public clouds bound together by standardized networking that enables data and workload portability.",
        importance:
          "Balances compliance with burst elasticity so sensitive data stays private while peaks overflow safely to the cloud.",
        cloudWiseImplementation:
          "Rule DEP-02 selects Hybrid Cloud when campus residency is required AND peak/avg ratio ≥ 2.5 or monthly egress exceeds 250 GB.",
        realWorldExample:
          "Keeping student PII on campus servers while bursting result-day web traffic to public cloud instances.",
        tryLink: "/analyze",
        tryLabel: "Test College ERP Preset",
      },
      {
        id: "community-cloud",
        name: "Community Cloud",
        definition:
          "Infrastructure shared by several organizations with common concerns (mission, security requirements, compliance policies).",
        importance:
          "Shares hardware and administration costs across peer institutions without sacrificing sector-specific governance.",
        cloudWiseImplementation:
          "Rule DEP-03 recommends Community Cloud when the workload enables shared multi-institution collaboration without strict single-campus isolation.",
        realWorldExample:
          "A consortium of affiliated universities sharing a unified research computing and library cloud.",
        tryLink: "/analyze",
        tryLabel: "Configure Community Option",
      },
    ],
  },
] as const;
