import type { Metadata } from 'next' 
//@ts-ignore
import './globals.css'

export const metadata: Metadata = {
    title: 'Vows & Venues',
    description: 'Trusted matchmaking and wedding services platform for the Sri Lankan community',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    )
}