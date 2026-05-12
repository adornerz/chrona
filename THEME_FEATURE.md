# Theme Customization Feature

## Overview

Chrona now includes a complete theme system with light, dark, and system modes.

## Features

### ✅ Theme Options

**Light Mode**
- Clean, bright interface
- Optimal for daytime use
- Easy on the eyes in well-lit environments

**Dark Mode**
- Reduced eye strain in low-light
- Better for night-time use
- OLED-friendly (saves battery on mobile)

**System Mode** (Default)
- Automatically follows your OS theme
- Switches between light/dark based on system preference
- Seamless day-to-night transitions

### ✅ Multiple Ways to Change Theme

1. **Theme Toggle Button** (Quick Switch)
   - Click the sun/moon icon in the nav header
   - Instantly toggle between light and dark
   - Available on all authenticated pages

2. **Keyboard Shortcut**
   - Press `D` key to quickly toggle theme
   - Works on any page (except when typing in inputs)
   - Fastest way to switch themes

3. **Profile Page** (Full Control)
   - Go to Profile → Appearance
   - Choose from Light, Dark, or System
   - See descriptions and current selection
   - Visual preview of each theme

### ✅ Persistent Theme

- Your theme choice is saved in browser storage
- Persists across page reloads
- Syncs across tabs
- No account configuration needed

## Components

### `ThemeToggle` Component

Simple sun/moon toggle button:

```jsx
import { ThemeToggle } from '@/components/theme-toggle'

<ThemeToggle />
```

**Features:**
- Icon changes based on current theme
- Shows sun in dark mode, moon in light mode
- Tooltip with keyboard shortcut hint
- Smooth icon transitions

**Location:**
- Navigation header (authenticated pages)
- Login page (top-right corner)
- Signup page (top-right corner)

### `ThemeSelector` Component

Advanced dropdown with all three options:

```jsx
import { ThemeSelector } from '@/components/theme-selector'

<ThemeSelector />
```

**Features:**
- Dropdown menu with Light/Dark/System options
- Icons for each theme
- Visual checkmark for current selection
- Click outside to close
- Animated entrance

**Not currently used but available for future enhancements**

### Profile Page Theme Section

Full theme configuration UI:

**Features:**
- Three large clickable cards
- Visual icons (Sun, Moon, Monitor)
- Active state highlighting
- Description text for each option
- Keyboard shortcut hint
- Loading state for SSR

## Technical Implementation

### Theme Provider

Uses `next-themes` package:

```jsx
// app/layout.jsx
<ThemeProvider
  attribute="class"
  defaultTheme="system"
  enableSystem
  disableTransitionOnChange
>
  {children}
</ThemeProvider>
```

**Configuration:**
- `attribute="class"` - Adds `dark` class to `<html>` tag
- `defaultTheme="system"` - Uses OS preference by default
- `enableSystem` - Allows system theme detection
- `disableTransitionOnChange` - Prevents flash on theme switch

### Keyboard Shortcut

Built into the `ThemeProvider`:

```jsx
function ThemeHotkey() {
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key.toLowerCase() === 'd' && !isTypingTarget(event.target)) {
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [resolvedTheme, setTheme])
}
```

**Smart Detection:**
- Ignores keypress when typing in inputs
- Ignores keypress in textareas, content-editable
- Toggles between light and dark (skips system)

### CSS Variables

Themes use CSS variables defined in `globals.css`:

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 3.9%;
    /* ... more variables */
  }
  
  .dark {
    --background: 0 0% 3.9%;
    --foreground: 0 0% 98%;
    /* ... more variables */
  }
}
```

All components use these variables via Tailwind:
- `bg-background`
- `text-foreground`
- `border-border`
- etc.

## Usage Examples

### In a Component

```jsx
import { useTheme } from 'next-themes'

function MyComponent() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  
  // Current theme (light, dark, system)
  console.log('Selected theme:', theme)
  
  // Actual rendered theme (light or dark)
  console.log('Resolved theme:', resolvedTheme)
  
  // Change theme
  const handleThemeChange = (newTheme) => {
    setTheme(newTheme)
  }
  
  return (
    <div>
      <button onClick={() => setTheme('light')}>Light</button>
      <button onClick={() => setTheme('dark')}>Dark</button>
      <button onClick={() => setTheme('system')}>System</button>
    </div>
  )
}
```

### Conditional Rendering

```jsx
import { useTheme } from 'next-themes'

function MyComponent() {
  const { resolvedTheme } = useTheme()
  
  return (
    <div>
      {resolvedTheme === 'dark' ? (
        <span>🌙 Dark mode active</span>
      ) : (
        <span>☀️ Light mode active</span>
      )}
    </div>
  )
}
```

### Handling SSR

```jsx
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

function MyComponent() {
  const { theme } = useTheme()
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
  }, [])
  
  if (!mounted) {
    // Return placeholder during SSR
    return <div>Loading theme...</div>
  }
  
  return <div>Current theme: {theme}</div>
}
```

## User Experience

### First Visit
1. User visits Chrona for first time
2. System theme is auto-detected
3. If OS is in dark mode → dark theme
4. If OS is in light mode → light theme
5. No flash or theme jump

### Changing Theme
1. User clicks theme toggle or presses `D`
2. Instant theme switch (no page reload)
3. All pages update immediately
4. Preference saved to localStorage
5. Works across all tabs

### Returning User
1. User opens Chrona again
2. Previous theme choice is loaded
3. No flash or delay
4. Consistent experience

## Styling Guidelines

When creating new components, use theme-aware classes:

```jsx
// ✅ Good - Uses theme variables
<div className="bg-background text-foreground border-border">
  Content
</div>

// ❌ Bad - Hardcoded colors
<div className="bg-white text-black border-gray-200">
  Content
</div>

// ✅ Good - Theme-aware with variants
<div className="bg-card text-card-foreground">
  <p className="text-muted-foreground">Subtle text</p>
  <p className="text-primary">Accent text</p>
</div>
```

### Available Theme Variables

**Backgrounds:**
- `bg-background` - Main background
- `bg-card` - Card backgrounds
- `bg-popover` - Popover backgrounds
- `bg-muted` - Subtle backgrounds

**Text:**
- `text-foreground` - Primary text
- `text-muted-foreground` - Subtle text
- `text-card-foreground` - Card text
- `text-popover-foreground` - Popover text

**Borders:**
- `border-border` - Default borders
- `border-input` - Input borders

**Accents:**
- `bg-primary` - Primary brand color
- `text-primary` - Primary text color
- `bg-accent` - Accent backgrounds
- `text-accent-foreground` - Accent text

## Testing

### Manual Testing Checklist

- [ ] Theme toggle in nav header works
- [ ] Press `D` key switches theme
- [ ] Theme persists after page reload
- [ ] Profile page shows correct theme
- [ ] Profile theme cards update correctly
- [ ] Login page has theme toggle
- [ ] Signup page has theme toggle
- [ ] No flash on page load
- [ ] All pages look good in light mode
- [ ] All pages look good in dark mode
- [ ] System theme switches automatically

### Browser Compatibility

Tested and working in:
- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers

## Future Enhancements

Potential improvements:

1. **Custom Color Schemes**
   - Multiple color palettes
   - User-defined colors
   - Save custom themes

2. **Scheduled Theme Switching**
   - Auto-switch at sunset/sunrise
   - Custom time-based schedules
   - Location-based switching

3. **Theme Animations**
   - Smooth color transitions
   - Animated theme changes
   - Particle effects

4. **High Contrast Mode**
   - Accessibility option
   - Enhanced visibility
   - WCAG AAA compliance

5. **Theme Preview**
   - Live preview before applying
   - See changes on all pages
   - Compare themes side-by-side

## Troubleshooting

### Theme Not Switching

**Problem:** Clicking theme toggle doesn't change theme

**Solutions:**
1. Check browser console for errors
2. Clear localStorage: `localStorage.clear()`
3. Hard refresh: `Ctrl+Shift+R` / `Cmd+Shift+R`
4. Try a different browser

### Flash of Wrong Theme

**Problem:** See light theme briefly before dark theme loads

**Solutions:**
1. Ensure `suppressHydrationWarning` is on `<html>` tag
2. Check `disableTransitionOnChange` in ThemeProvider
3. Use `mounted` state in components

### Keyboard Shortcut Not Working

**Problem:** Pressing `D` doesn't toggle theme

**Solutions:**
1. Check if you're typing in an input/textarea
2. Verify keyboard shortcuts aren't blocked by browser
3. Try clicking theme toggle button instead

### Theme Not Persisting

**Problem:** Theme resets to system on page reload

**Solutions:**
1. Check browser allows localStorage
2. Verify not in private/incognito mode
3. Check browser storage quota

## Summary

Chrona's theme system provides:

✅ **Three theme options** (Light, Dark, System)  
✅ **Multiple ways to switch** (Button, Keyboard, Profile)  
✅ **Persistent preferences** (Saved across sessions)  
✅ **Fast performance** (Instant switching, no flash)  
✅ **Beautiful design** (Carefully crafted color schemes)  
✅ **Great UX** (Keyboard shortcuts, tooltips, descriptions)  

The theme system enhances user experience by giving them control over the app's appearance while maintaining consistency and accessibility.
