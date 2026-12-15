export const CIRCLE_DIVISIONS: Record<string, string[]> = {
  Chennai: [
    "Chennai",
    "Tiruvallur",
    "Chengalpattu",
    "Kanchipuram",
  ],
  AAZP: ["WL__Chennai"],
  Vellore: ["Vellore", "Ranipet", "Tirupattur", "Tiruvannamalai"],
  Viluppuram: ["Viluppuram", "Cuddalore", "Kallakurichi"],
  Dharmapuri: ["Dharmapuri", "Hosur"],
  Salem: ["Attur", "Salem", "Namakkal"],
  Trichy: [
    "Pudukkottai",
    "Tiruchirappalli",
    "Ariyalur",
    "Perambalur",
    "WL_Nagapattinam",
    "Thiruvarur",
    "Thanjavur",
    "Mayiladuthurai",
  ],
  Dindigul: ["Dindigul", "Kodaikanal", "Karur"],
  SMTR: [
    "Madurai",
    "Megamalai",
    "Theni",
    "Srivilliputhur",
    "Ramanathapuram \\ ramand territary",
    "Sivagangai",
    "Ramanathapuram WL \\ ramand wl",
  ],
  KMTR: [
    "Tenkasi",
    "Tirunelveli",
    "Kalakad",
    "Ambasamudram",
    "Thoothukudi",
    "Kanniyakumari",
  ],
  ATR: ["Coimbatore", "Pollachi", "Tiruppur"],
  MTR: [
    "Nilgiris Forest Division",
    "Udhagamandalam",
    "Gudalur",
    "Masinagudi",
  ],
  STR: ["Erode", "Sathyamangalam", "Hassanur"],
};

export const CIRCLES = Object.keys(CIRCLE_DIVISIONS);

export const RF_RL_OPTIONS = ["RF", "RL"] as const;
export const GEOSPATIAL_MISMATCH_OPTIONS = ["NULL", "Slight", "Moderate", "Heavy"] as const;
export const YES_NO_OPTIONS = ["Yes", "No"] as const;
export const SURVEY_NOT_AVAILABLE_OPTIONS = [
  "Notification",
  "Portal",
  "Both",
  "NULL",
] as const;
export const SURVEY_NO_XX_OPTIONS = ["Full", "Partially", "NULL"] as const;
export const VERIFIED_BY_OPTIONS = [
  "CCF (IT)",
  "Sharmila FR",
  "Duraibabu FRO",
  "Bhuvaneshwari FR",
  "Shashank",
] as const;
