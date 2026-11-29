import assert from 'node:assert';
import test from 'node:test';
import { authService } from '../services/authService';
import { documentService } from '../services/documentService';
import { storageAdapter } from '../adapters/storageAdapter';

test('Document Upload & MIME Type Verification Tests', async (t) => {
  const reg = await authService.register(`upload.${Date.now()}@example.edu`, 'SecurePass123!', 'Upload Tester');
  const userId = reg.user.id;

  await t.test('1. StorageAdapter: Content-Type resolution rules', () => {
    // A: Explicit valid MIME type is preserved
    assert.strictEqual(
      storageAdapter.resolveContentType('test.pdf', Buffer.from('%PDF-1.4'), 'application/pdf'),
      'application/pdf'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('photo.png', Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'image/png'),
      'image/png'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('photo.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'),
      'image/jpeg'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('photo.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpg'),
      'image/jpg'
    );

    // B: When declared MIME is application/octet-stream, resolves via buffer magic bytes
    assert.strictEqual(
      storageAdapter.resolveContentType('doc.bin', Buffer.from('%PDF-1.7 sample data'), 'application/octet-stream'),
      'application/pdf'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('doc.bin', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'application/octet-stream'),
      'image/png'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('doc.bin', Buffer.from([0xff, 0xd8, 0xff, 0xe1]), 'application/octet-stream'),
      'image/jpeg'
    );

    // C: When declared MIME is missing or empty, resolves via storageKey extension
    assert.strictEqual(
      storageAdapter.resolveContentType('transcript.pdf', Buffer.from('data')),
      'application/pdf'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('id_card.png', Buffer.from('data')),
      'image/png'
    );
    assert.strictEqual(
      storageAdapter.resolveContentType('profile.jpg', Buffer.from('data')),
      'image/jpeg'
    );
  });

  await t.test('2. DocumentService: Valid PDF upload preserves application/pdf', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.5 test document stream content');
    const mockPdf: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'annual_report.pdf',
      encoding: '7bit',
      mimetype: 'application/pdf',
      size: pdfBuffer.length,
      buffer: pdfBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    const doc = await documentService.uploadDocument(userId, mockPdf, 'transcript', 'Annual Report');
    assert.strictEqual(doc.mime_type, 'application/pdf');
    assert.strictEqual(doc.category, 'transcript');
    assert.ok(doc.storage_key.endsWith('.pdf'));

    // Clean up
    await documentService.deleteDocument(doc.id, userId);
  });

  await t.test('3. DocumentService: Valid PNG upload preserves image/png', async () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const mockPng: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'signature.png',
      encoding: '7bit',
      mimetype: 'image/png',
      size: pngBuffer.length,
      buffer: pngBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    const doc = await documentService.uploadDocument(userId, mockPng, 'student_id', 'Digital Signature');
    assert.strictEqual(doc.mime_type, 'image/png');
    assert.ok(doc.storage_key.endsWith('.png'));

    // Clean up
    await documentService.deleteDocument(doc.id, userId);
  });

  await t.test('4. DocumentService: Valid JPEG/JPG upload preserves image/jpeg or image/jpg', async () => {
    const jpgBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const mockJpg: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'id_front.jpg',
      encoding: '7bit',
      mimetype: 'image/jpeg',
      size: jpgBuffer.length,
      buffer: jpgBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    const doc = await documentService.uploadDocument(userId, mockJpg, 'student_id', 'ID Card Front');
    assert.strictEqual(doc.mime_type, 'image/jpeg');
    assert.ok(doc.storage_key.endsWith('.jpg'));

    // Clean up
    await documentService.deleteDocument(doc.id, userId);
  });

  await t.test('5. DocumentService: Generic application/octet-stream with PDF content resolves to application/pdf', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4 binary stream with generic octet mime');
    const mockOctetPdf: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'statement.pdf',
      encoding: '7bit',
      mimetype: 'application/octet-stream', // Generic MIME from naive client
      size: pdfBuffer.length,
      buffer: pdfBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    const doc = await documentService.uploadDocument(userId, mockOctetPdf, 'income_certificate', 'Income Statement');
    assert.strictEqual(doc.mime_type, 'application/pdf', 'Must resolve to verified application/pdf');
    assert.ok(doc.storage_key.endsWith('.pdf'));

    // Clean up
    await documentService.deleteDocument(doc.id, userId);
  });

  await t.test('6. Security: Rejects mismatched MIME type and file contents (MAGIC_BYTE_MISMATCH)', async () => {
    // Declares application/pdf but buffer contains invalid ASCII text
    const fakePdfBuffer = Buffer.from('NOT A PDF FILE AT ALL');
    const mockFakePdf: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'fake.pdf',
      encoding: '7bit',
      mimetype: 'application/pdf',
      size: fakePdfBuffer.length,
      buffer: fakePdfBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    await assert.rejects(async () => {
      await documentService.uploadDocument(userId, mockFakePdf, 'transcript');
    }, /File contents do not match application\/pdf specification|MAGIC_BYTE_MISMATCH/);

    // Declares application/pdf but buffer has PNG signature
    const pngAsPdfBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
    const mockPngAsPdf: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'deceptive.pdf',
      encoding: '7bit',
      mimetype: 'application/pdf',
      size: pngAsPdfBuffer.length,
      buffer: pngAsPdfBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    await assert.rejects(async () => {
      await documentService.uploadDocument(userId, mockPngAsPdf, 'transcript');
    }, /File contents \(image\/png\) do not match declared MIME type \(application\/pdf\)|MAGIC_BYTE_MISMATCH/);
  });

  await t.test('7. Security: Rejects unsupported file types (INVALID_MIME_TYPE)', async () => {
    const exeBuffer = Buffer.from('MZ\x90\x00\x03\x00\x00\x00');
    const mockExe: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'malware.exe',
      encoding: '7bit',
      mimetype: 'application/x-msdownload',
      size: exeBuffer.length,
      buffer: exeBuffer,
      destination: '',
      filename: '',
      path: '',
      stream: null as any,
    };

    await assert.rejects(async () => {
      await documentService.uploadDocument(userId, mockExe, 'transcript');
    }, /File type 'application\/x-msdownload' is not permitted|INVALID_MIME_TYPE/);
  });
});
