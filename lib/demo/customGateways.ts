// lib/demo/customGateways.ts
//
// Demonstration manual payment gateway configurations.

export const DEMO_CUSTOM_GATEWAYS = [
  {
    id: "gw-zelle",
    name: "Zelle Instant Transfer",
    accountInfo: "Zelle ID: pay@maison.com / +1 (555) 019-2834 (Enrolled via Chase Bank)",
    instructions: "Send payment directly via your mobile banking app (Chase, Bank of America, Wells Fargo) using our Zelle ID above. Enter your Sender Email/Phone and Confirmation Code below.",
    enabled: true,
  },
  {
    id: "gw-venmo",
    name: "Venmo Business Pay",
    accountInfo: "Venmo Handle: @MaisonAtelier (Verification Digits: 2834)",
    instructions: "Transfer payment on the Venmo mobile app to @MaisonAtelier. Include your name in the payment memo and enter your Venmo username and Transaction ID below.",
    enabled: true,
  },
  {
    id: "gw-cashapp",
    name: "Cash App Instant",
    accountInfo: "Cashtag: $MaisonLuxury / pay@maison.com",
    instructions: "Send payment via Cash App to $MaisonLuxury. Enter your $Cashtag handle or phone number and the receipt Web Confirmation number below.",
    enabled: true,
  },
];
