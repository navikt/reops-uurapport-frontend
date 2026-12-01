import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { User } from "@src/types";
import MobileNavbar from "./MobileNavbar";

const { setTheme, location, themeState } = vi.hoisted(() => ({
  setTheme: vi.fn(),
  location: { pathname: "/reports/example" },
  themeState: { theme: "system" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ ...themeState, setTheme }),
}));

const user: User = {
  email: "test.user@nav.no",
  name: "Test User",
  teams: [],
  reports: [],
  isAdmin: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  location.pathname = "/reports/example";
  themeState.theme = "system";
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((media: string) => ({
      media,
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

async function openMenu(isAdmin = false) {
  render(<MobileNavbar user={{ ...user, isAdmin }} />);
  fireEvent.click(screen.getByRole("button", { name: "Meny" }));
  return screen.findByRole("menu");
}

describe("MobileNavbar", () => {
  it("has a text home link and a labeled menu trigger", () => {
    render(<MobileNavbar user={user} />);
    expect(
      screen.getByRole("link", { name: "UU-rapport – til forsiden" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Meny" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("shows account details, theme choices and active navigation without logout", async () => {
    const menu = within(await openMenu());
    expect(menu.getByText(user.email)).toBeInTheDocument();
    expect(menu.getByRole("menuitem", { name: "Rapporter" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(menu.getByRole("menuitem", { name: "Forside" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(
      menu.queryByRole("menuitem", { name: "Admin" }),
    ).not.toBeInTheDocument();
    expect(menu.queryByText(/logg ut/i)).not.toBeInTheDocument();
    expect(menu.getByRole("menuitemradio", { name: "System" })).toBeChecked();
    fireEvent.click(menu.getByRole("menuitemradio", { name: "Mørkt" }));
    expect(setTheme).toHaveBeenCalledWith("dark");
    fireEvent.click(menu.getByRole("menuitemradio", { name: "Lyst" }));
    expect(setTheme).toHaveBeenCalledWith("light");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("includes Admin only for admins", async () => {
    const menu = within(await openMenu(true));
    expect(menu.getByRole("menuitem", { name: "Admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
  });

  it("closes after selecting a navigation link", async () => {
    const menu = within(await openMenu());
    const link = menu.getByRole("menuitem", { name: "Team" });
    link.addEventListener("click", (event) => event.preventDefault(), {
      once: true,
    });
    fireEvent.click(link);
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  it("closes with Escape and returns focus to the trigger", async () => {
    await openMenu();
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Meny" })).toHaveFocus(),
    );
  });

  it("has no automated accessibility violations", async () => {
    const menu = await openMenu(true);
    expect((await axe(menu)).violations).toEqual([]);
  });
});
