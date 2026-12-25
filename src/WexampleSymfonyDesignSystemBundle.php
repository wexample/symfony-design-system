<?php

namespace Wexample\SymfonyDesignSystem;

use Wexample\SymfonyDesignSystem\Interface\DesignSystemElementsBundleInterface;
use Wexample\SymfonyHelpers\Class\AbstractBundle;
use Wexample\SymfonyHelpers\Interface\LoaderBundleInterface;

class WexampleSymfonyDesignSystemBundle extends AbstractBundle implements LoaderBundleInterface, DesignSystemElementsBundleInterface
{
    public static function getDesignSystemElementsPath(): string
    {
        return __DIR__ . '/../assets/';
    }
}
