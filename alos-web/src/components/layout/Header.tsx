import { Bell, Search } from "lucide-react";

interface HeaderProps {
    userName?: string;
    role?: string;
}

export function Header({ userName = "Associate", role = "Legal Team" }: HeaderProps) {
    return (
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-10">
            {/* Search Bar */}
            <div className="w-full max-w-lg relative hidden md:block">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-gray-400" />
                </div>
                <input
                    type="text"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-md leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition duration-150 ease-in-out"
                    placeholder="Search cases, clients, or documents..."
                />
            </div>

            {/* Right Actions */}
            <div className="flex items-center space-x-6">
                <button className="relative p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none">
                    <Bell className="h-5 w-5" />
                    <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-danger ring-2 ring-white" />
                </button>

                <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white font-medium text-sm">
                        {userName.charAt(0)}
                    </div>
                    <div className="ml-3 hidden md:block">
                        <p className="text-sm font-medium text-gray-700">{userName}</p>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">{role}</p>
                    </div>
                </div>
            </div>
        </header>
    );
}
