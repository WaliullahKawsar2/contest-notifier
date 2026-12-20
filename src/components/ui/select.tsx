"use client";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

export function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <Select.Root
      value={value}
      onValueChange={(key) => {
        const option = options.find(([id]) => id === key);
        if (option) onChange(option[0]);
      }}
    >
      <Select.Trigger aria-label={label} className="picker">
        <Select.Value />
        <Select.Icon asChild>
          <ChevronDown aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="picker-menu"
          position="popper"
          collisionPadding={12}
          sideOffset={6}
        >
          <Select.ScrollUpButton className="picker-scroll">
            <ChevronUp />
          </Select.ScrollUpButton>
          <Select.Viewport className="picker-options">
            {options.map(([key, text]) => (
              <Select.Item className="picker-item" key={key} value={key}>
                <Select.ItemText>{text}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="picker-scroll">
            <ChevronDown />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
