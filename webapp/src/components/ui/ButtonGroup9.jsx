import React from 'react';
import { LucideIcon, ArchiveIcon, CopyPlusIcon, PencilRulerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

const actions = [
  { icon: PencilRulerIcon, label: 'Customize' },
  { icon: CopyPlusIcon, label: 'Clone' },
  { icon: ArchiveIcon, label: 'Archive' },
];

const ButtonGroup9 = () => {
  return (
    <div className="inline-flex w-fit -space-x-px rounded-full shadow-sm">
      {actions.map((action, index) => {
        const Icon = action.icon;
        const isFirst = index === 0;
        const isLast = index === actions.length - 1;

        return (
          <Button
            key={action.label}
            variant="outline"
            className={[
              'border-border/70 bg-white text-foreground hover:bg-zinc-50 h-8 gap-2 rounded-none px-4 text-[0.8rem] shadow-none focus-visible:z-10',
              isFirst ? 'rounded-l-full' : '',
              isLast ? 'rounded-r-full' : '',
            ].join(' ')}
          >
            <Icon className="text-muted-foreground size-4" />
            {action.label}
          </Button>
        );
      })}
    </div>
  );
};

export default ButtonGroup9;
