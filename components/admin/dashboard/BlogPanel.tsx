// components/admin/dashboard/BlogPanel.tsx
//
// Editorial blog surface. Owns its data hook so the dashboard parent
// stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import { useAdminBlog } from "@/hooks/admin/useAdminBlog";

import { BlogTab, BlogEditorModal } from "@/components/admin/dashboard/tabRegistry";

export const BlogPanel = ({ active }: { active: boolean }) => {
  const {
    blogPosts,
    isLoadingBlog,
    isBlogModalOpen,
    setIsBlogModalOpen,
    fetchBlogPosts,
    blogTitle,
    setBlogTitle,
    blogCategory,
    setBlogCategory,
    blogExcerpt,
    setBlogExcerpt,
    blogContent,
    setBlogContent,
    blogImage,
    setBlogImage,
    blogStatus,
    setBlogStatus,
    isUploadingBlogImg,
    blogBlocks,
    setBlogBlocks,
    handleEditBlogPost,
    resetBlogForm,
    handleCreateBlogPost,
    handleBlogImageUpload,
    handleDeleteBlogPost,
  } = useAdminBlog({ active });

  if (!active) return null;

  return (
    <>
      <BlogTab
        blogPosts={blogPosts}
        handleDeleteBlogPost={handleDeleteBlogPost}
        handleEditBlogPost={handleEditBlogPost}
        isLoadingBlog={isLoadingBlog}
        resetBlogForm={resetBlogForm}
        setIsBlogModalOpen={setIsBlogModalOpen}
        refetchBlogPosts={fetchBlogPosts}
      />

      {isBlogModalOpen && (
        <BlogEditorModal
          blogBlocks={blogBlocks}
          blogCategory={blogCategory}
          blogContent={blogContent}
          blogExcerpt={blogExcerpt}
          blogImage={blogImage}
          blogStatus={blogStatus}
          blogTitle={blogTitle}
          handleBlogImageUpload={handleBlogImageUpload}
          handleCreateBlogPost={handleCreateBlogPost}
          isUploadingBlogImg={isUploadingBlogImg}
          setBlogBlocks={setBlogBlocks}
          setBlogCategory={setBlogCategory}
          setBlogContent={setBlogContent}
          setBlogExcerpt={setBlogExcerpt}
          setBlogImage={setBlogImage}
          setBlogStatus={setBlogStatus}
          setBlogTitle={setBlogTitle}
          setIsBlogModalOpen={setIsBlogModalOpen}
        />
      )}
    </>
  );
};
