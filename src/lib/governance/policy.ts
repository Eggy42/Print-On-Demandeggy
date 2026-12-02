/**
 * Human approval policy.
 *
 * The agents may research, analyse, generate artwork, price and prepare drafts
 * on their own. Anything that publishes, spends money or is hard to undo needs
 * the owner's explicit approval. Those "locked" actions cannot be switched to
 * automatic from the Settings page — that is deliberate.
 */
export type ActionType =
  | "publish_listing"
  | "purchase_sample"
  | "activate_ads"
  | "increase_ad_budget"
  | "add_subscription"
  | "financial_change"
  | "delete_published_product"
  | "generate_designs"
  | "create_provider_draft"
  | "prepare_listing_draft";

export type ActionPolicy = {
  label: string;
  description: string;
  /** Locked actions ALWAYS require approval, regardless of settings. */
  locked: boolean;
  /** For unlocked actions: automatic unless the owner turns it off. */
  autoByDefault: boolean;
};

export const ACTION_POLICIES: Record<ActionType, ActionPolicy> = {
  publish_listing: {
    label: "Publish a listing",
    description: "Make a product live on Etsy or another sales channel (Etsy charges a listing fee).",
    locked: true,
    autoByDefault: false,
  },
  purchase_sample: {
    label: "Order a product sample",
    description: "Place a paid order with a print provider.",
    locked: true,
    autoByDefault: false,
  },
  activate_ads: {
    label: "Activate paid advertising",
    description: "Turn on Etsy Ads or any other paid promotion.",
    locked: true,
    autoByDefault: false,
  },
  increase_ad_budget: {
    label: "Increase an advertising budget",
    description: "Raise daily or total ad spend.",
    locked: true,
    autoByDefault: false,
  },
  add_subscription: {
    label: "Add a paid subscription",
    description: "Sign up for any paid plan or service.",
    locked: true,
    autoByDefault: false,
  },
  financial_change: {
    label: "Other financial change",
    description: "Any change with significant financial consequences.",
    locked: true,
    autoByDefault: false,
  },
  delete_published_product: {
    label: "Delete a published product",
    description: "Remove a live product (not easily reversible: reviews and history are lost).",
    locked: true,
    autoByDefault: false,
  },
  generate_designs: {
    label: "Generate design concepts",
    description: "Create AI artwork for a validated opportunity (uses AI budget, nothing is published).",
    locked: false,
    autoByDefault: true,
  },
  create_provider_draft: {
    label: "Create print-provider drafts",
    description: "Create unpublished products in Printify to get mockups and exact costs (free).",
    locked: false,
    autoByDefault: true,
  },
  prepare_listing_draft: {
    label: "Prepare listing drafts",
    description: "Write titles, descriptions and tags as internal drafts (nothing is published).",
    locked: false,
    autoByDefault: true,
  },
};

export type AutomationSettings = { auto: Partial<Record<ActionType, boolean>> };

export function isAutoApproved(action: ActionType, settings: AutomationSettings | undefined): boolean {
  const policy = ACTION_POLICIES[action];
  if (!policy || policy.locked) return false;
  return settings?.auto?.[action] ?? policy.autoByDefault;
}
