const fs = require('fs');

const path = 'src/components/issues/issue-filter-bar.tsx';
let content = fs.readFileSync(path, 'utf8');

const find1 = `<button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearchVal('');
              updateFilters({ search: '' });
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >`;
const replace1 = `<button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearchVal('');
              updateFilters({ search: '' });
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >`;

if (content.includes(find1)) {
    // Already good
}

const find2 = `              <button
                type="button"
                aria-pressed={!filterParams.assignment || filterParams.assignment === 'all'}
                onClick={() => updateFilters({ assignment: 'all' })}
                className={\`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 \${(!filterParams.assignment || filterParams.assignment === 'all') ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}\`}
              >All</button>
              <button
                type="button"
                aria-pressed={filterParams.assignment === 'unassigned'}
                onClick={() => updateFilters({ assignment: 'unassigned' })}
                className={\`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 \${filterParams.assignment === 'unassigned' ? 'bg-background shadow-sm text-amber-600' : 'text-muted-foreground hover:text-foreground'}\`}
              >Unassigned</button>
              <button
                type="button"
                aria-pressed={filterParams.assignment === 'assigned'}
                onClick={() => updateFilters({ assignment: 'assigned' })}
                className={\`px-3 py-1.5 text-[12px] font-semibold rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 \${filterParams.assignment === 'assigned' ? 'bg-background shadow-sm text-emerald-600' : 'text-muted-foreground hover:text-foreground'}\`}
              >Assigned</button>`;

if (content.includes(find2)) {
    // Already good
}
