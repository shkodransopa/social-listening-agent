import { SearchPage } from "@/components/search-page";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-semibold text-balance sm:text-3xl">
          Find a moment. Start a conversation.
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          Discover public conversations that matter, and respond with care.
        </p>
      </div>
      <SearchPage />
    </main>
  );
}
