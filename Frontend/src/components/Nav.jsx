import { Newjob } from "@/components/newjob";
import { RoleBadge } from "@/components/RBACComponents";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";


const Nav = () => {
  const { logout, userRole, userProfile } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <div>
      <header className="flex h-16 shrink-0 items-center gap-3 px-4 border-b">
        <SidebarTrigger className={"-ml-1"} />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <h1 className="font-bold text-2xl">Job Forge</h1>

        <div className="ml-auto flex items-center gap-4">
            <Newjob />
            {userRole && <RoleBadge role={userRole} />}
            {userProfile && (
              <span className="text-sm text-gray-600 hidden md:inline">
                {userProfile.displayName || userProfile.email}
              </span>
            )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </header>
    </div>
  );
};

export default Nav;
