<?php

namespace Wexample\SymfonyDesignSystem\Tests\Unit\Service;

use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Wexample\SymfonyDesignSystem\Service\ChunkedUploadReceiver;

/**
 * A file received in pieces, as a browser sends them: what is taken, what is
 * taken once however many times it comes, and what is refused.
 */
class ChunkedUploadReceiverTest extends TestCase
{
    private string $directory;

    /** @var string[] */
    private array $pieces = [];

    protected function setUp(): void
    {
        $this->directory = sys_get_temp_dir().'/wexample-upload-test-'.bin2hex(random_bytes(6));
    }

    protected function tearDown(): void
    {
        // The directory the file lands in, and the one its pieces wait in.
        foreach ([$this->directory, sys_get_temp_dir().'/wexample-uploads/'.sha1($this->directory)] as $directory) {
            array_map('unlink', glob($directory.'/*') ?: []);

            if (is_dir($directory)) {
                rmdir($directory);
            }
        }

        array_map('unlink', array_filter($this->pieces, 'is_file'));
    }

    private function piece(string $content): UploadedFile
    {
        $this->pieces[] = $path = (string) tempnam(sys_get_temp_dir(), 'piece');
        file_put_contents($path, $content);

        return new UploadedFile($path, 'blob', null, null, true);
    }

    /**
     * The answer to a piece did not come back, so the browser sends the piece
     * again: the server has it already, and answers as it did the first time.
     */
    public function testAPieceSentAgainAfterALostAnswerIsTakenOnce(): void
    {
        $receiver = new ChunkedUploadReceiver();

        $this->assertNull($receiver->receive($this->directory, 'upload-1', 'notes.txt', 0, 9, $this->piece('abc')));
        $this->assertNull($receiver->receive($this->directory, 'upload-1', 'notes.txt', 3, 9, $this->piece('def')));
        $this->assertNull($receiver->receive($this->directory, 'upload-1', 'notes.txt', 3, 9, $this->piece('def')));

        $path = $receiver->receive($this->directory, 'upload-1', 'notes.txt', 6, 9, $this->piece('ghi'));

        $this->assertSame($this->directory.'/notes.txt', $path);
        $this->assertSame('abcdefghi', file_get_contents($path));
    }

    public function testAPieceFromAGapIsStillRefused(): void
    {
        $receiver = new ChunkedUploadReceiver();
        $receiver->receive($this->directory, 'upload-1', 'notes.txt', 0, 9, $this->piece('abc'));

        $this->expectException(\InvalidArgumentException::class);

        $receiver->receive($this->directory, 'upload-1', 'notes.txt', 6, 9, $this->piece('ghi'));
    }

    /**
     * The size a file declares is the one its address was asked about: a file
     * said to be one byte is not stored whole because more came with it.
     */
    public function testAFirstPieceLargerThanTheDeclaredSizeIsRefused(): void
    {
        $receiver = new ChunkedUploadReceiver();

        try {
            $receiver->receive($this->directory, 'upload-1', 'notes.txt', 0, 1, $this->piece('far more than one byte'));
            $this->fail('A piece larger than the size declared was taken.');
        } catch (\InvalidArgumentException) {
        }

        $this->assertFileDoesNotExist($this->directory.'/notes.txt');
    }

    public function testALastPieceGoingPastTheDeclaredSizeIsRefused(): void
    {
        $receiver = new ChunkedUploadReceiver();
        $receiver->receive($this->directory, 'upload-1', 'notes.txt', 0, 6, $this->piece('abc'));

        try {
            $receiver->receive($this->directory, 'upload-1', 'notes.txt', 3, 6, $this->piece('def and a lot more'));
            $this->fail('A piece going past the size declared was taken.');
        } catch (\InvalidArgumentException) {
        }

        $this->assertFileDoesNotExist($this->directory.'/notes.txt');

        // Nothing of it was kept: the piece the file was waiting for completes it.
        $path = $receiver->receive($this->directory, 'upload-1', 'notes.txt', 3, 6, $this->piece('def'));

        $this->assertSame('abcdef', file_get_contents((string) $path));
    }
}
