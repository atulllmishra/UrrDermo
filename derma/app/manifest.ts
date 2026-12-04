import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UrrDermo Clinical AI Dermatology",
    short_name: "UrrDermo",
    description:
      "Minimalist AI dermatology scan, symptom intake, and SHA-256 authenticated prescriptions.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#171717",
  };
}
