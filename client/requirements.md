## Packages
framer-motion | Animations for page transitions and UI elements
uuid | Generating unique device IDs
lucide-react | Icons for the interface (already in base, but emphasizing usage)
clsx | Utility for constructing className strings conditionally
tailwind-merge | Utility for merging Tailwind classes safely

## Notes
- Need to generate a unique `deviceId` on first load and store in localStorage to track sessions.
- Authentication flow requires `deviceId` in the payload.
- Admin routes should be protected based on `user.role === 'admin'`.
- Chat interface needs to handle scrolling to bottom on new messages.
