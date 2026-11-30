// pdfmake 0.2'nin hazır tarayıcı paketleri için en küçük tip bildirimi (paket kendi tiplerini taşımıyor).
declare module 'pdfmake/build/pdfmake.min.js' {
  interface PdfBelgesi {
    getBlob(geriCagir: (blob: Blob) => void): void;
  }
  const pdfMake: {
    vfs?: Record<string, string>;
    addVirtualFileSystem?: (vfs: Record<string, string>) => void;
    createPdf(tanim: unknown): PdfBelgesi;
  };
  export default pdfMake;
}
declare module 'pdfmake/build/vfs_fonts.js' {
  const vfs: Record<string, string>;
  export default vfs;
}
