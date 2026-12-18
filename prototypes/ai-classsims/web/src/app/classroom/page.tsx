import { Suspense } from "react";
import { ClassroomApp } from "./classroom-app";

export default function ClassroomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted-foreground">
          Loading classroom…
        </div>
      }
    >
      <ClassroomApp />
    </Suspense>
  );
}
