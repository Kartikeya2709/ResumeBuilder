"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Icon } from "@iconify/react"
import { iconToSVG, getIconData } from "@iconify/utils"

interface IconPickerProps {
  selectedIcon?: string
  onSelect: (icon: string) => void
}

/**
 * Common icon list
 */
const COMMON_ICONS = [
  // Personal info related
  { icon: "mdi:account", label: "User" },
  { icon: "mdi:phone", label: "Phone" },
  { icon: "mdi:email", label: "Email" },
  { icon: "mdi:map-marker", label: "Address" },
  { icon: "mdi:web", label: "Website" },
  { icon: "mdi:github", label: "GitHub" },
  { icon: "mdi:linkedin", label: "LinkedIn" },
  { icon: "mdi:wechat", label: "WeChat" },

  // Resume module related
  { icon: "mdi:briefcase", label: "Work" },
  { icon: "mdi:school", label: "Education" },
  { icon: "mdi:certificate", label: "Certificate" },
  { icon: "mdi:lightbulb", label: "Skills" },
  { icon: "mdi:rocket", label: "Projects" },
  { icon: "mdi:star", label: "Honors" },
  { icon: "mdi:heart", label: "Interests" },
  { icon: "mdi:account-group", label: "Team" },

  // General icons
  { icon: "mdi:text-box", label: "Text" },
  { icon: "mdi:information", label: "Info" },
  { icon: "mdi:check-circle", label: "Done" },
  { icon: "mdi:clock", label: "Time" },
  { icon: "mdi:calendar", label: "Date" },
  { icon: "mdi:flag", label: "Flag" },
  { icon: "mdi:target", label: "Target" },
  { icon: "mdi:trophy", label: "Trophy" },
]

/**
 * Get icon SVG path data
 */
export async function getIconSvgPath(iconName: string): Promise<string | null> {
  if (!iconName) return null;
  
  try {
    // Parse icon name, e.g. "mdi:account" => { prefix: "mdi", name: "account" }
    const [prefix, name] = iconName.split(":");
    if (!prefix || !name) return null;
    
    // Get icon data from Iconify API
    const response = await fetch(`https://api.iconify.design/${prefix}.json?icons=${name}`);
    const data = await response.json();
    
    if (!data || !data.icons || !data.icons[name]) {
      return null;
    }
    
    // Use @iconify/utils to convert icon data to SVG
    const iconData = getIconData(data, name);
    if (!iconData) return null;
    
    const svg = iconToSVG(iconData, { height: "auto" });
    return svg.body;
  } catch (error) {
    console.error("Failed to get icon SVG path:", error);
    return null;
  }
}

/**
 * Icon picker component
 */
export default function IconPicker({ selectedIcon, onSelect }: IconPickerProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [searchResults, setSearchResults] = useState<{icon: string, label: string}[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Initially show common icon list
  const filteredIcons = searchTerm ? 
    searchResults : 
    COMMON_ICONS.filter(
      ({ icon, label }) => 
        icon.toLowerCase().includes(searchTerm.toLowerCase()) || 
        label.toLowerCase().includes(searchTerm.toLowerCase())
    )

  // Use Iconify API to search icons
  useEffect(() => {
    const searchIcons = async () => {
      if (!searchTerm || searchTerm.length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(searchTerm)}&limit=24`);
        const data = await response.json();
        
        if (data && data.icons) {
          const results = data.icons.map((icon: string) => ({
            icon,
            label: icon.split(":")[1] || icon
          }));
          setSearchResults(results);
        }
      } catch (error) {
        console.error("Failed to search icons:", error);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(() => {
      searchIcons();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  return (
    <div className="space-y-4">
      {/* Search box */}
      <Input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search icons..."
        className="w-full"
      />

      {/* Icon grid */}
      <ScrollArea className="h-64">
        <div className="grid grid-cols-6 gap-2 p-1">
          {/* Empty option */}
          <Button
            key="empty-icon"
            variant={selectedIcon === "" ? "default" : "outline"}
            size="sm"
            onClick={() => onSelect("")}
            className="h-12 w-12 p-0 flex flex-col items-center justify-center gap-1"
            title="No icon"
          >
            <div className="w-5 h-5 border border-dashed border-gray-400 rounded-sm flex items-center justify-center">
              <span className="text-xs text-gray-400">None</span>
            </div>
          </Button>
          
          {/* Icon list */}
          {filteredIcons.map(({ icon, label }) => (
            <Button
              key={icon}
              variant={selectedIcon === icon ? "default" : "outline"}
              size="sm"
              onClick={() => {
                getIconSvgPath(icon).then(svgPath => {
                  onSelect(svgPath || "");
                });
              }}
              className="h-12 w-12 p-0 flex flex-col items-center justify-center gap-1"
              title={label}
            >
              <Icon icon={icon} className="w-5 h-5" />
            </Button>
          ))}
          
          {/* Search status */}
          {isSearching && (
            <div className="col-span-6 py-4 text-center text-sm text-gray-500">
              Searching icons...
            </div>
          )}
          
          {/* Empty search results */}
          {searchTerm && !isSearching && searchResults.length === 0 && (
            <div className="col-span-6 py-4 text-center text-sm text-gray-500">
              No matching icons found
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
