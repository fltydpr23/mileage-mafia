"use client";

import { Component, type ReactNode } from "react";

/**
 * The 3D stage is decoration. If WebGL or a chunk fails, the form must keep
 * working, so this swallows the failure and renders nothing.
 */
export default class StageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[registration] 3D stage failed; continuing without it.", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

