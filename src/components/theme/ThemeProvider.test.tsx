import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useTheme } from "next-themes";
import { ThemeProvider } from "./ThemeProvider";

function ThemeControl() {
  const { setTheme } = useTheme();
  return <button onClick={() => setTheme("dark")}>Dark theme</button>;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }),
  );
});

describe("ThemeProvider", () => {
  it("keeps the executable pre-paint script in server-rendered HTML", () => {
    const html = renderToString(
      <ThemeProvider>
        <p>Content</p>
      </ThemeProvider>,
    );
    expect(html).toContain('type="text/javascript"');
    expect(html).toContain("localStorage.getItem");
  });

  it("uses an inert script on client mounts and still applies saved themes", async () => {
    localStorage.setItem("theme", "dark");
    const { container } = render(
      <ThemeProvider>
        <p>Content</p>
      </ThemeProvider>,
    );
    expect(container.querySelector("script")).toHaveAttribute(
      "type",
      "text/plain",
    );
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
  });

  it("still switches themes and saves the selection", async () => {
    render(
      <ThemeProvider>
        <ThemeControl />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dark theme" }));
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(localStorage.getItem("theme")).toBe("dark");
  });
});
