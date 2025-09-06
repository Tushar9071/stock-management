import Link from "next/link";
import { Button } from "@/components/ui/button";

interface BackButtonProps {
  href?: string;
  label?: string;
}

export function BackButton({
  href = "/dashboard",
  label = "Back to Dashboard",
}: BackButtonProps) {
  return (
    <Link href={href}>
      <Button
        variant="ghost"
        className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 mb-4"
      >
        <svg
          className="w-4 h-4 mr-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 19l-7-7 7-7"
          />
        </svg>
        {label}
      </Button>
    </Link>
  );
}
