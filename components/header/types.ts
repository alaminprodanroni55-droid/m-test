// components/header/types.ts
// Shared navigation link interfaces for the header suite.

export interface NavSubLinkItem {
  id: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface DynamicHeaderLink {
  id?: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
  children?: NavSubLinkItem[];
}
