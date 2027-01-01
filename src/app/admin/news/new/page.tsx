import React from "react";
import { requireSiteAdminPage } from "@/lib/admin/access";
import { NewsEditor } from "@/components/admin/news/NewsEditor";
import { deleteNewsPost, saveNewsPost, setNewsPublished } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewNewsPostPage() {
  await requireSiteAdminPage();
  return (
    <NewsEditor
      post={null}
      actions={{ save: saveNewsPost, setPublished: setNewsPublished, remove: deleteNewsPost }}
    />
  );
}
