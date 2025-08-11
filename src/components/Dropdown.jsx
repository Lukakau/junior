import { useState } from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
import Input from "./Input"

export default function Dropdown({ header, title, options = [], value, onChange, inputProps = {} }) {
  const [selected, setSelected] = useState(value || "");

  const handleSelect = (option) => {
    setSelected(option.label);
    onChange?.(option.label);
    option.onClick?.(option.label);
  };

  return (
    <div className="flex flex-col gap-2">
    <h1>
      {header}
    </h1>
      <Menu as="div" className="relative inline-block">
        <MenuButton
          className={`
            input input-md input-primary w-64 flex items-center justify-between
            px-3 py-2 text-left
            focus:outline-none focus:ring-2 focus:ring-primary
          `}
        >
          <span className={`${selected ? "text-base-content" : "text-base-content/50"}`}>
            {selected || title}
          </span>
          <ChevronDownIcon aria-hidden="true" className="w-5 h-5 text-gray-400 ml-2" />
        </MenuButton>
        <MenuItems
          className="absolute left-0 z-10 mt-2 w-full origin-top rounded-md bg-white shadow-lg outline-1 outline-black/5"
        >
          <div className="py-1">
            {options.map((option, idx) => (
              <MenuItem key={idx}>
                <button
                  type="button"
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  onClick={() => handleSelect(option)}
                >
                  {option.label}
                </button>
              </MenuItem>
            ))}
          </div>
        </MenuItems>
      </Menu>
    </div>
  );
}
