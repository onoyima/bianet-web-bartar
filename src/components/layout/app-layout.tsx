import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Home, Building2, MessageSquare, Bell, User, LogOut, Moon, Sun, Menu, Settings, ChevronRight, BellDot, Handshake, FileText, TrendingUp, ShoppingCart } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { customFetch, ChatWidget } from "@workspace/api-client-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const { data: unreadData } = useQuery({
    queryKey: ["unread-notifications"],
    queryFn: () => customFetch<{ meta: { total: number } }>("/api/v1/notifications?isRead=false&limit=1"),
    refetchInterval: 30000,
  });
  const unreadCount = unreadData?.meta?.total ?? 0;

  const { data: cartData } = useQuery({
    queryKey: ["cart-count"],
    queryFn: () => customFetch<{ data: unknown[]; count: number }>("/api/v1/cart"),
    refetchInterval: 15000,
  });
  const cartCount = cartData?.count ?? 0;

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Bartar Exchange", href: "/bartar", icon: Building2, exact: true },
    { name: "Deals", href: "/bartar/deals", icon: Handshake },
    { name: "RFQ", href: "/bartar/rfq", icon: FileText },
    { name: "Market Intel", href: "/bartar/market-intel", icon: TrendingUp },
    { name: "Messages", href: "/messages", icon: MessageSquare },
  ];

  const bottomLinks = [
    { name: "Notifications", href: "/notifications", icon: BellDot },
    { name: "Profile", href: "/profile", icon: User },
  ];

  const SidebarContent = ({ showLabels = true }: { showLabels?: boolean }) => (
    <nav className="flex-1 py-4 px-3 space-y-1">
      {navigation.map((item) => {
        const isActive = item.exact ? location === item.href : location.startsWith(item.href);
        return (
          <Link
            key={item.name}
            href={item.href}
            title={!showLabels ? item.name : undefined}
            className={`flex items-center ${showLabels ? "gap-3 px-3" : "justify-center px-2"} py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {showLabels && <span className="truncate">{item.name}</span>}
          </Link>
        );
      })}
      <hr className="my-2 border-sidebar-border" />
      {bottomLinks.map((item) => {
        const isActive = location.startsWith(item.href);
        return (
          <Link
            key={item.name}
            href={item.href}
            title={!showLabels ? item.name : undefined}
            className={`flex items-center ${showLabels ? "gap-3 px-3" : "justify-center px-2"} py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {showLabels && <span className="truncate">{item.name}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="h-dvh overflow-hidden flex bg-background">
      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex ${collapsed ? "w-16" : "w-64"} border-r border-border bg-sidebar flex-shrink-0 flex-col transition-all duration-300 ease-in-out`}>
        <div className={`h-16 flex items-center ${collapsed ? "justify-center px-2" : "px-6"} border-b border-sidebar-border transition-all duration-300`}>
          {collapsed ? (
            <Building2 className="h-8 w-8 text-primary animate-pulse" />
          ) : (
            <img src="/bartar-logo.png" alt="Bartar" className="h-8 max-w-full object-contain" />
          )}
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarContent showLabels={!collapsed} />
        </div>
        <div className="p-4 border-t border-sidebar-border flex justify-center">
          <Button
            variant="ghost"
            title={collapsed ? "Log Out" : undefined}
            className={`w-full ${collapsed ? "justify-center px-2" : "justify-start"} text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent`}
            onClick={logout}
          >
            <LogOut className={`h-5 w-5 flex-shrink-0 ${collapsed ? "" : "mr-3"}`} />
            {!collapsed && <span>Log Out</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-border bg-background flex items-center justify-between px-4 md:px-8">
          {/* Menu Triggers */}
          <div className="flex items-center gap-2">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
                  <img src="/bartar-logo.png" alt="Bartar" className="h-8" />
                </div>
                <SidebarContent showLabels={true} />
                <div className="p-4 border-t border-sidebar-border">
                  <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent" onClick={logout}>
                    <LogOut className="h-5 w-5 mr-3" />
                    Log Out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:flex text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => setCollapsed(!collapsed)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>

          {/* Right Section - Cart, Notifications, Theme, Profile */}
          <div className="flex items-center gap-3">
            {/* Cart */}
            <Button variant="ghost" size="icon" asChild className="relative">
              <Link href="/cart">
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center h-4 min-w-[16px] px-1 text-[10px] font-bold text-white bg-primary rounded-full">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </Button>

            {/* Notifications */}
            <Button variant="ghost" size="icon" asChild className="relative">
              <Link href="/notifications">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center h-4 min-w-[16px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* User Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.avatarUrl || ""} />
                    <AvatarFallback>
                      {(user?.firstName?.[0] || "") + (user?.lastName?.[0] || "")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline-flex text-sm font-medium">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <ChevronRight className="h-4 w-4 hidden md:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="w-full flex items-center gap-2 cursor-pointer">
                    <User className="h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/bartar/company-profile" className="w-full flex items-center gap-2 cursor-pointer">
                    <Settings className="h-4 w-4" />
                    <span>Company Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-red-600 cursor-pointer">
                  <LogOut className="h-4 w-4 mr-2" />
                  <span>Log Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
      <ChatWidget userId={user?.id} />
    </div>
  );
}
