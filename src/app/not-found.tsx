import React from "react";
import { ShoppingBasket } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      icon={<ShoppingBasket className="h-7 w-7" />}
      title="Page not found"
      description="The aisle or product you were looking for could not be found in El Amal Market."
      actionHref="/"
      actionLabel="Back to Home"
    />
  );
}
