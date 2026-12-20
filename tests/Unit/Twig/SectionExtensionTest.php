<?php

namespace Wexample\SymfonyDesignSystem\Tests\Unit\Twig;

use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Controller\ControllerReference;
use Symfony\Component\HttpKernel\Fragment\FragmentHandler;
use Symfony\Component\HttpKernel\Fragment\FragmentRendererInterface;
use Symfony\Component\Routing\Route;
use Symfony\Component\Routing\RouteCollection;
use Symfony\Component\Routing\RouterInterface;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AccessDecisionManagerInterface;
use Symfony\Component\Security\Http\AccessMapInterface;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Wexample\SymfonyDesignSystem\Attribute\PageSection;
use Wexample\SymfonyDesignSystem\Service\RouteAccessService;
use Wexample\SymfonyDesignSystem\Service\RouteGroupRegistry;
use Wexample\SymfonyDesignSystem\Twig\SectionExtension;

/**
 * A zone of a page as it is filled: every section that joined it, the lightest
 * first, each entered at its own address with what the page hands over — and
 * none the reader may not open.
 */
class SectionExtensionTest extends TestCase
{
    public function testAZoneDrawsItsSectionsTheLightestFirst(): void
    {
        $this->assertSame(
            '[/_sections/first?id=7][/_sections/second?id=7]',
            $this->extension(granted: ['ROLE_EDITOR'])->pageSections('board', ['id' => 7])
        );
    }

    public function testASectionTheReaderMayNotOpenIsLeftOut(): void
    {
        $this->assertSame(
            '[/_sections/first?id=7]',
            $this->extension(granted: [])->pageSections('board', ['id' => 7])
        );
    }

    public function testAZoneNobodyJoinedIsTheEmptyString(): void
    {
        $this->assertSame('', $this->extension(granted: ['ROLE_EDITOR'])->pageSections('elsewhere'));
    }

    private function extension(array $granted): SectionExtension
    {
        $routes = new RouteCollection();
        $routes->add('section_second', new Route('/_sections/second', ['_controller' => SectionExtensionTestController::class.'::second']));
        $routes->add('section_first', new Route('/_sections/first', ['_controller' => SectionExtensionTestController::class.'::first']));
        $routes->add('page', new Route('/page', ['_controller' => SectionExtensionTestController::class.'::page']));

        $router = $this->createStub(RouterInterface::class);
        $router->method('getRouteCollection')->willReturn($routes);
        $router->method('generate')->willReturnCallback(
            static fn (string $name, array $parameters = []) => $routes->get($name)->getPath().([] === $parameters ? '' : '?'.http_build_query($parameters))
        );

        $decision = $this->createStub(AccessDecisionManagerInterface::class);
        $decision->method('decide')->willReturnCallback(
            static fn (TokenInterface $token, array $attributes) => [] !== array_intersect($attributes, $granted)
        );

        $accessMap = $this->createStub(AccessMapInterface::class);
        $accessMap->method('getPatterns')->willReturn([null, null]);

        $requests = new RequestStack();
        $requests->push(Request::create('/page'));

        return new SectionExtension(
            new RouteGroupRegistry($router),
            new FragmentHandler($requests, [new SectionExtensionTestRenderer()], true),
            $router,
            new RouteAccessService($router, $requests, $accessMap, $decision, $this->createStub(TokenStorageInterface::class)),
        );
    }
}

/**
 * Draws a section as the address it was entered at, in place of the kernel.
 */
class SectionExtensionTestRenderer implements FragmentRendererInterface
{
    public function render(
        string|ControllerReference $uri,
        Request $request,
        array $options = []
    ): Response {
        return new Response('['.$uri.']');
    }

    public function getName(): string
    {
        return 'inline';
    }
}

class SectionExtensionTestController
{
    #[PageSection('board', 10)]
    public function first(): void
    {
    }

    #[PageSection('board', 20)]
    #[IsGranted('ROLE_EDITOR')]
    public function second(): void
    {
    }

    public function page(): void
    {
    }
}
