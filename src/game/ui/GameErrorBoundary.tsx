"use client";

import React from "react";

export class GameErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
          <div className="max-w-md rounded-2xl border border-foreground/15 bg-background px-6 py-5">
            <div className="text-lg font-semibold">Game crashed</div>
            <div className="mt-2 text-sm text-foreground/70">
              {this.state.error.message}
            </div>
            <button
              type="button"
              className="mt-4 h-11 w-full rounded-full bg-foreground text-background"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
