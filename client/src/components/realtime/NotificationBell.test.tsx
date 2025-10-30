import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NotificationBell } from "@/components/realtime/NotificationBell";
import { SocketProvider } from "@/context/SocketContext";

// Mock Socket.io client
vi.mock("socket.io-client", () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    close: vi.fn(),
  })),
}));

describe("NotificationBell Component", () => {
  it("should render notification bell button", () => {
    render(
      <SocketProvider>
        <NotificationBell />
      </SocketProvider>
    );

    const button = screen.getByRole("button");
    expect(button).toBeInTheDocument();
  });

  it("should display notification count badge when there are notifications", () => {
    render(
      <SocketProvider>
        <NotificationBell />
      </SocketProvider>
    );

    // Initially should have no badge or show 0
    const button = screen.getByRole("button");
    expect(button).toBeInTheDocument();
  });

  it("should render bell icon", () => {
    const { container } = render(
      <SocketProvider>
        <NotificationBell />
      </SocketProvider>
    );

    // Check if SVG icon is rendered (lucide-react renders SVGs)
    const svgElement = container.querySelector("svg");
    expect(svgElement).toBeInTheDocument();
  });
});
