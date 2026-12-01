"use client";

import { Button, Modal } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    title: "Valitse valmistusaika",
    cancel: "Peruuta",
  },
  en: {
    title: "Select prep time",
    cancel: "Cancel",
  },
};

interface PrepTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (minutes: number) => void;
}

const prepTimes = [10, 15, 20, 25, 30, 45, 60];

export default function PrepTimeModal({
  isOpen,
  onClose,
  onSelect,
}: PrepTimeModalProps) {
  const { language } = useLanguageStore();
  const t = translations[language];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.title} size="sm">
      <div className="grid grid-cols-2 gap-2">
        {prepTimes.map((minutes) => (
          <Button
            key={minutes}
            variant="outline"
            onClick={() => onSelect(minutes)}
            className="py-3"
          >
            {minutes} min
          </Button>
        ))}
      </div>
      <Button
        variant="secondary"
        onClick={onClose}
        className="mt-4 mb-4 w-full"
      >
        {t.cancel}
      </Button>
    </Modal>
  );
}
