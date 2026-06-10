"use client";

import * as React from "react";
import { useEffect, useState, useMemo } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import {
  BookOpen,
  Bot,
  GalleryVerticalEnd,
  SquareTerminal,
} from "lucide-react";

import { ENDPOINTS } from "../lib/constants";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { TeamSwitcher } from "./team.switcher";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

export function AppSidebar({ ...props }) {
  const [currentUser, setCurrentUser] = useState({
    name: "Loading...",
    email: "",
    role: "User",
    avatar: "",
  });

  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();

          const response = await fetch(ENDPOINTS.AUTH.ME, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });

          if (response.ok) {
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
             const dbUser = await response.json();
                setCurrentUser({
                  name: dbUser.data.displayName || user.displayName || user.email.split("@")[0],
                  email: user.email,
                  role: (dbUser.data.role || "user").toUpperCase(),
                  avatar: user.photoURL || "",
                });
            } else {
              console.error(
                "Backend sent HTML instead of JSON. Check your API route.",
              );
            }
          } else {
            console.error("Backend error status:", response.status);
          }
        } catch (error) {
          console.error("Error fetching role from MongoDB:", error);
          setCurrentUser((prev) => ({
            ...prev,
            email: user.email,
            name: user.displayName || user.email.split("@")[0],
          }));
        }
      }
    });

    return () => unsubscribe();
  }, [auth]);

  const teamsData = useMemo(
    () => [
      {
        name: currentUser.name,
        logo: GalleryVerticalEnd,
        plan: `ROLE: ${currentUser.role}`,
      },
    ],
    [currentUser.name, currentUser.role],
  );

  const navMain = [
    { title: "Dashboard", url: "/", icon: SquareTerminal, isActive: true },
    { title: "Logs Page", url: "/logs", icon: Bot },
    { title: "History", url: "/history", icon: BookOpen },
  ];

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={teamsData} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={currentUser} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
