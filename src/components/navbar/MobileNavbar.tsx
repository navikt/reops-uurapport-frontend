"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  ChevronDownIcon,
  FileTextIcon,
  GavelSoundBlockIcon,
  HouseIcon,
  PersonGroupIcon,
} from "@navikt/aksel-icons";
import { ActionMenu, Button } from "@navikt/ds-react";
import type { User } from "@src/types";
import styles from "./MobileNavbar.module.css";

interface MobileNavbarProps {
  user: User;
}

const MobileNavbar = ({ user }: MobileNavbarProps) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const links = [
    { href: "/", label: "Forside", icon: HouseIcon },
    { href: "/teams", label: "Team", icon: PersonGroupIcon },
    { href: "/reports", label: "Rapporter", icon: FileTextIcon },
  ];
  const isCurrent = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  useEffect(() => {
    // A portaled menu otherwise stays open when resizing to desktop.
    const desktop = window.matchMedia("(min-width: 769px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className={styles.header}>
      <NextLink
        href="/"
        className={styles.homeLink}
        aria-label="UU-rapport – til forsiden"
      >
        UU-rapport
      </NextLink>
      <ActionMenu open={open} onOpenChange={setOpen} size="medium">
        <ActionMenu.Trigger>
          <Button
            variant="secondary-neutral"
            className={styles.menuButton}
            icon={<ChevronDownIcon aria-hidden />}
            iconPosition="right"
            aria-expanded={open}
          >
            Meny
          </Button>
        </ActionMenu.Trigger>
        <ActionMenu.Content align="end" className={styles.menu}>
          <ActionMenu.Group aria-label="Hovedmeny">
            {links.map(({ href, label, icon: Icon }) => (
              <ActionMenu.Item
                key={href}
                as={NextLink}
                href={href}
                icon={<Icon aria-hidden />}
                className={styles.navLink}
                aria-current={isCurrent(href) ? "page" : undefined}
              >
                {label}
              </ActionMenu.Item>
            ))}
          </ActionMenu.Group>
          {user.isAdmin && (
            <>
              <ActionMenu.Divider />
              <ActionMenu.Group aria-label="Administrasjon">
                <ActionMenu.Item
                  as={NextLink}
                  href="/admin"
                  icon={<GavelSoundBlockIcon aria-hidden />}
                  className={styles.navLink}
                  aria-current={isCurrent("/admin") ? "page" : undefined}
                >
                  Admin
                </ActionMenu.Item>
              </ActionMenu.Group>
            </>
          )}
          <ActionMenu.Divider />
          <ActionMenu.Label>
            <div>
              <span className={styles.accountLabel}>Innlogget som</span>
              <span className={styles.email}>{user.email}</span>
            </div>
          </ActionMenu.Label>
          <ActionMenu.RadioGroup
            label="Utseende"
            value={theme ?? "light"}
            onValueChange={setTheme}
          >
            <ActionMenu.RadioItem
              value="light"
              onSelect={(event) => event.preventDefault()}
            >
              Lyst
            </ActionMenu.RadioItem>
            <ActionMenu.RadioItem
              value="dark"
              onSelect={(event) => event.preventDefault()}
            >
              Mørkt
            </ActionMenu.RadioItem>
            <ActionMenu.RadioItem
              value="system"
              onSelect={(event) => event.preventDefault()}
            >
              System
            </ActionMenu.RadioItem>
          </ActionMenu.RadioGroup>
        </ActionMenu.Content>
      </ActionMenu>
    </div>
  );
};

export default MobileNavbar;
