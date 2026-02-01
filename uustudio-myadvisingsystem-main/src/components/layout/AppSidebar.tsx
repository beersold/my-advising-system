import { useLocation } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/hooks/useAuth';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  Home,
  Users,
  Calendar,
  Clock,
  User,
  LogOut,
  Settings,
  BookOpen,
  Bell,
} from 'lucide-react';

const studentNavItems = [
  { title: 'Dashboard', url: '/student/dashboard', icon: Home },
  { title: 'Find Advisors', url: '/advisors', icon: Users },
  { title: 'My Bookings', url: '/student/bookings', icon: Calendar },
  { title: 'Profile', url: '/profile', icon: User },
];

const advisorNavItems = [
  { title: 'Dashboard', url: '/advisor/dashboard', icon: Home },
  { title: 'My Availability', url: '/advisor/availability', icon: Clock },
  { title: 'Bookings', url: '/advisor/bookings', icon: Calendar },
  { title: 'Profile', url: '/profile', icon: User },
];

const adminNavItems = [
  { title: 'Dashboard', url: '/admin/dashboard', icon: Home },
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Bookings', url: '/admin/bookings', icon: Calendar },
  { title: 'Settings', url: '/admin/settings', icon: Settings },
];

export function AppSidebar() {
  const { profile, signOut } = useAuth();
  const location = useLocation();

  const getNavItems = () => {
    switch (profile?.role) {
      case 'student':
        return studentNavItems;
      case 'advisor':
        return advisorNavItems;
      case 'admin':
        return adminNavItems;
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-sidebar-primary" />
          <span className="font-bold text-lg">MyAdvisingSystem</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className="flex items-center gap-3 px-3 py-2 rounded-md transition-colors hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex flex-col gap-2">
          <div className="text-sm">
            <p className="font-medium">{profile?.full_name || 'User'}</p>
            <p className="text-sidebar-foreground/70 text-xs capitalize">{profile?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={signOut}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
